import { describe, expect, it } from 'vitest'
import type { FetchLike, FetchReply } from '../src/shared/driveStore.ts'
import { GEMINI_BAD_KEY, GEMINI_MODEL, GEMINI_NO_SEARCH, GEMINI_SEARCH_LIMIT, askGeminiSearch, geminiUrl } from '../src/shared/gemini.ts'

function fake(status: number, body: unknown) {
  const bodies: string[] = []
  const urls: string[] = []
  const fetchFn: FetchLike = async (url, init) => {
    urls.push(url)
    bodies.push(String(init?.body ?? ''))
    const r: FetchReply = { ok: status < 400, status, json: async () => body, text: async () => JSON.stringify(body) }
    return r
  }
  return { fetchFn, bodies, urls }
}
const grounded = {
  candidates: [{
    content: { parts: [{ text: '[{"name": "Spice House"}]' }] },
    groundingMetadata: {
      webSearchQueries: ['thai takeaway near Newtown'],
      groundingChunks: [{ web: { uri: 'https://example.com/spice', title: 'example.com' } }],
    },
  }],
}

describe('askGeminiSearch', () => {
  it('search-request', async () => {
    const f = fake(200, grounded)
    await askGeminiSearch(f.fetchFn, ' key1 ', 'Find Thai')
    expect(f.urls).toEqual([geminiUrl(GEMINI_MODEL)])
    expect(f.bodies[0]).toBe(JSON.stringify({ contents: [{ parts: [{ text: 'Find Thai' }] }], tools: [{ google_search: {} }] }))
  })
  it('search-answer', async () => {
    expect(await askGeminiSearch(fake(200, grounded).fetchFn, 'k', 'x')).toEqual({
      text: '[{"name": "Spice House"}]',
      sources: [{ title: 'example.com', uri: 'https://example.com/spice' }],
      searches: ['thai takeaway near Newtown'],
    })
    const plain = { candidates: [{ content: { parts: [{ text: 'Hi' }] } }] }
    expect(await askGeminiSearch(fake(200, plain).fetchFn, 'k', 'x')).toEqual({ text: 'Hi', sources: [], searches: [] })
  })
  it('search-unavailable', async () => {
    const said = (status: number, message: string) => fake(status, { error: { code: status, message } }).fetchFn
    await expect(askGeminiSearch(said(400, 'Search Grounding is not supported.'), 'k', 'x'))
      .rejects.toThrow(GEMINI_NO_SEARCH + '\nGoogle said: Search Grounding is not supported.')
    await expect(askGeminiSearch(said(403, 'Tool google_search is not enabled.'), 'k', 'x'))
      .rejects.toThrow(GEMINI_NO_SEARCH + '\nGoogle said: Tool google_search is not enabled.')
    expect(GEMINI_NO_SEARCH).toBe('Live Google search is not available on your Gemini key, so Gemini cannot look things up just now.')
  })
  it('search-key-errors', async () => {
    const said = (status: number, message: string) => fake(status, { error: { code: status, message } }).fetchFn
    await expect(askGeminiSearch(said(400, 'API key not valid. Please pass a valid API key.'), 'k', 'x'))
      .rejects.toThrow(GEMINI_BAD_KEY + '\nGoogle said: API key not valid. Please pass a valid API key.')
    await expect(askGeminiSearch(said(401, 'Request had invalid credentials.'), 'k', 'x'))
      .rejects.toThrow(GEMINI_BAD_KEY + '\nGoogle said: Request had invalid credentials.')
    await expect(askGeminiSearch(fake(400, {}).fetchFn, 'k', 'x')).rejects.toThrow(GEMINI_BAD_KEY)
    await expect(askGeminiSearch(fake(429, {}).fetchFn, 'k', 'x')).rejects.toThrow(GEMINI_SEARCH_LIMIT)
    await expect(askGeminiSearch(said(429, 'You exceeded your current quota.'), 'k', 'x'))
      .rejects.toThrow(GEMINI_SEARCH_LIMIT + '\nGoogle said: You exceeded your current quota.')
  })
  it('search-no-key', async () => {
    const f = fake(200, grounded)
    await expect(askGeminiSearch(f.fetchFn, '  ', 'x')).rejects.toThrow('No Gemini key: add your own key in Settings to use this.')
    expect(f.bodies).toHaveLength(0)
  })
  it('search-no-answer', async () => {
    await expect(askGeminiSearch(fake(200, {}).fetchFn, 'k', 'x')).rejects.toThrow('Gemini gave no answer.')
  })
})
