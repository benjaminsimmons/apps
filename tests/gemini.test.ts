import { describe, expect, it } from 'vitest'
import type { FetchLike, FetchReply } from '../src/shared/driveStore.ts'
import { GEMINI_MODEL, askGemini, geminiUrl } from '../src/shared/gemini.ts'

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
    await expect(askGemini(fake(429, {}).fetchFn, 'k', 'x')).rejects.toThrow('Gemini error 429')
  })
  it('no-answer', async () => {
    await expect(askGemini(fake(200, {}).fetchFn, 'k', 'x')).rejects.toThrow('Gemini gave no answer.')
    await expect(askGemini(fake(200, { candidates: [{ content: { parts: [] } }] }).fetchFn, 'k', 'x')).rejects.toThrow('Gemini gave no answer.')
  })
})
