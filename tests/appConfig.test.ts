// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AI_LOG_KEY, GEMINI_KEY, SETTINGS_FILE, fetchFn, takeSignInReply } from '../src/appConfig.ts'
import { readAiLog } from '../src/shared/aiLog.ts'

describe('appConfig', () => {
  beforeEach(() => { window.localStorage.clear(); window.location.hash = '' })
  it('names: the main version keeps its own key and settings file', () => {
    expect(GEMINI_KEY).toBe('apps:gemini-key')
    expect(SETTINGS_FILE).toBe('settings.json')
  })
  it('no-reply: an ordinary address is left alone', () => {
    window.location.hash = '#/trip'
    expect(takeSignInReply()).toBeNull()
    expect(window.location.hash).toBe('#/trip')
    expect(window.localStorage.length).toBe(0)
  })
  it('ai-log: every Gemini request through the apps\' fetch is logged in this browser, under the app it came from', async () => {
    expect(AI_LOG_KEY).toBe('apps:ai-log')
    const answer = { candidates: [{ content: { parts: [{ text: 'Hi' }] } }], usageMetadata: { promptTokenCount: 3, candidatesTokenCount: 1 } }
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, status: 200, json: async () => answer, text: async () => '' })))
    window.location.hash = '#/menu/meals'
    const r = await fetchFn('https://generativelanguage.googleapis.com/v1beta/models/m1:generateContent', { method: 'POST', body: JSON.stringify({ contents: [{ parts: [{ text: 'Hello?' }] }] }) })
    expect(await r.json()).toEqual(answer)
    expect(readAiLog(window.localStorage, AI_LOG_KEY)).toMatchObject([{ app: 'menu', model: 'm1', sent: 'Hello?', received: 'Hi', inputTokens: 3, outputTokens: 1 }])
    await fetchFn('https://www.googleapis.com/drive/v3/files', { method: 'GET' })
    expect(readAiLog(window.localStorage, AI_LOG_KEY)).toHaveLength(1)
    vi.unstubAllGlobals()
  })
})
