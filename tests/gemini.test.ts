import { describe, expect, it } from 'vitest'
import type { FetchLike, FetchReply } from '../src/shared/driveStore.ts'
import { GEMINI_BAD_KEY, GEMINI_BUSY, GEMINI_MODEL, GEMINI_UNREACHABLE, askGemini, geminiUrl } from '../src/shared/gemini.ts'

type Call = { url: string; init?: { method?: string; headers?: Record<string, string>; body?: string } }
function fake(status: number, body: unknown) {
  const calls: Call[] = []
  const fetchFn: FetchLike = async (url: string, init?: { method?: string; headers?: Record<string, string>; body?: string }) => {
    calls.push({ url, init })
    const r: FetchReply = { ok: status < 400, status, json: async () => body, text: async () => JSON.stringify(body) }
    return r
  }
  return { fetchFn, calls }
}
const good = { candidates: [{ content: { parts: [{ text: 'Hel' }, { text: 'lo' }] } }] }

describe('gemini', () => {
  it('url', () => {
    expect(geminiUrl('m1')).toBe('https://generativelanguage.googleapis.com/v1beta/models/m1:generateContent')
  })
  it('no-key', async () => {
    const f = fake(200, good)
    await expect(askGemini(f.fetchFn, '  ', 'hi')).rejects.toThrow('No Gemini key: add your own key in Settings to use this.')
    expect(f.calls).toHaveLength(0)
  })
  it('request', async () => {
    const f = fake(200, good)
    await askGemini(f.fetchFn, ' key1 ', 'Plan my day')
    expect(f.calls).toHaveLength(1)
    expect(f.calls[0].url).toBe(geminiUrl(GEMINI_MODEL))
    // gemini-2.5-flash is closed to new keys; checked with a real key on 2026-12-12.
    expect(GEMINI_MODEL).toBe('gemini-3.5-flash-lite')
    expect(f.calls[0].init?.method).toBe('POST')
    expect(f.calls[0].init?.headers?.['Content-Type']).toBe('application/json')
    expect(f.calls[0].init?.headers?.['x-goog-api-key']).toBe('key1')
    expect(f.calls[0].init?.body).toBe(JSON.stringify({ contents: [{ parts: [{ text: 'Plan my day' }] }] }))
    await askGemini(f.fetchFn, 'k', 'x', 'other-model')
    expect(f.calls[1].url).toBe(geminiUrl('other-model'))
  })
  it('answer', async () => {
    expect(await askGemini(fake(200, good).fetchFn, 'k', 'x')).toBe('Hello')
  })
  it('http-error', async () => {
    await expect(askGemini(fake(429, {}).fetchFn, 'k', 'x')).rejects.toThrow(GEMINI_BUSY)
    await expect(askGemini(fake(400, {}).fetchFn, 'k', 'x')).rejects.toThrow(GEMINI_BAD_KEY)
    await expect(askGemini(fake(403, {}).fetchFn, 'k', 'x')).rejects.toThrow(GEMINI_BAD_KEY)
    await expect(askGemini(fake(500, {}).fetchFn, 'k', 'x')).rejects.toThrow('Gemini error 500')
    expect(GEMINI_BUSY).toBe('Gemini is busy, or your free allowance is used up. Try again later.')
    expect(GEMINI_BAD_KEY).toBe('Gemini did not accept your key. Check it in Settings.')
  })
  it('google-reason', async () => {
    const said = (status: number, message: string) => fake(status, { error: { code: status, message, status: 'X' } }).fetchFn
    await expect(askGemini(said(400, 'API key not valid. Please pass a valid API key.'), 'k', 'x'))
      .rejects.toThrow(GEMINI_BAD_KEY + '\nGoogle said: API key not valid. Please pass a valid API key.')
    await expect(askGemini(said(403, 'User location is not supported for the API use.'), 'k', 'x'))
      .rejects.toThrow(GEMINI_BAD_KEY + '\nGoogle said: User location is not supported for the API use.')
    await expect(askGemini(said(401, '  Request had invalid credentials.  '), 'k', 'x'))
      .rejects.toThrow(GEMINI_BAD_KEY + '\nGoogle said: Request had invalid credentials.')
    // No message, an empty one, or a reply that is not JSON: only our own words.
    const plain = async (f: FetchLike) => { try { await askGemini(f, 'k', 'x') } catch (e) { return (e as Error).message } return '' }
    expect(await plain(fake(400, {}).fetchFn)).toBe(GEMINI_BAD_KEY)
    expect(await plain(said(403, '   '))).toBe(GEMINI_BAD_KEY)
    const notJson: FetchLike = async () => ({ ok: false, status: 403, json: async () => { throw new SyntaxError('bad') }, text: async () => '<html>' })
    expect(await plain(notJson)).toBe(GEMINI_BAD_KEY)
    // A very long reason is cut to 300 characters and ends with an ellipsis.
    const long = await plain(said(400, 'a'.repeat(400)))
    expect(long).toBe(GEMINI_BAD_KEY + '\nGoogle said: ' + 'a'.repeat(299) + '…')
    // Other codes keep their own words: Google's reason is only added for 400, 401 and 403.
    expect(await plain(said(429, 'Quota exceeded'))).toBe(GEMINI_BUSY)
  })
  it('unreachable', async () => {
    const offline: FetchLike = async () => { throw new TypeError('Failed to fetch') }
    await expect(askGemini(offline, 'k', 'x')).rejects.toThrow(GEMINI_UNREACHABLE)
    expect(GEMINI_UNREACHABLE).toBe('Could not reach Gemini. Check your internet connection and try again.')
  })
  it('no-answer', async () => {
    await expect(askGemini(fake(200, {}).fetchFn, 'k', 'x')).rejects.toThrow('Gemini gave no answer.')
    await expect(askGemini(fake(200, { candidates: [{ content: { parts: [] } }] }).fetchFn, 'k', 'x')).rejects.toThrow('Gemini gave no answer.')
  })
})
