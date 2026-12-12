import { describe, expect, it } from 'vitest'
import { DRIVE_FILES, DRIVE_UPLOAD, type FetchLike } from '../src/shared/driveStore.ts'
import { APPDATA_SCOPE, GEMINI_MODELS, settingsStore, validateGeminiKey } from '../src/shared/userSettings.ts'

type Call = { url: string; method: string; headers: Record<string, string>; body: string }

// A made-up Drive app data folder holding at most one file. No real Google calls.
function fakeAppData(start: string | null, failWith = 0) {
  const calls: Call[] = []
  let content = start
  const fetchFn: FetchLike = async (url, init) => {
    calls.push({ url, method: init?.method ?? 'GET', headers: init?.headers ?? {}, body: init?.body ?? '' })
    if (failWith) return { ok: false, status: failWith, json: async () => ({}), text: async () => 'secret detail' }
    if (url.startsWith(DRIVE_FILES + '?q=')) return { ok: true, status: 200, json: async () => ({ files: content === null ? [] : [{ id: 'file-1' }] }), text: async () => '' }
    if (url === DRIVE_FILES + '/file-1?alt=media') return { ok: true, status: 200, json: async () => ({}), text: async () => content ?? '' }
    if (url.startsWith(DRIVE_UPLOAD + '/file-1')) { content = init?.body ?? ''; return { ok: true, status: 200, json: async () => ({}), text: async () => '' } }
    if (url.startsWith(DRIVE_UPLOAD + '?uploadType=multipart')) {
      content = (init?.body ?? '').split('\r\n\r\n')[2].split('\r\n--')[0]
      return { ok: true, status: 200, json: async () => ({ id: 'file-1' }), text: async () => '' }
    }
    return { ok: false, status: 404, json: async () => ({}), text: async () => '' }
  }
  return { calls, fetchFn, content: () => content }
}
const token = async () => 'made-up-token'
const NOW = new Date('2027-01-04T09:00:00.000Z')

describe('user settings', () => {
  it('find', async () => {
    const d = fakeAppData(JSON.stringify({ geminiApiKey: 'made-up-key' }))
    const s = settingsStore(d.fetchFn, token, 'settings.json')
    await s.get()
    await s.get()
    const lists = d.calls.filter((c) => c.url.startsWith(DRIVE_FILES + '?q='))
    expect(lists).toHaveLength(1)
    expect(lists[0].url).toBe(DRIVE_FILES + '?q=' + encodeURIComponent("name='settings.json' and trashed=false") + '&spaces=appDataFolder&fields=files(id)&pageSize=1')
    expect(lists[0].headers.Authorization).toBe('Bearer made-up-token')
    expect(APPDATA_SCOPE).toBe('https://www.googleapis.com/auth/drive.appdata')
  })
  it('get', async () => {
    expect(await settingsStore(fakeAppData(null).fetchFn, token, 'settings.json').get()).toEqual({})
    expect(await settingsStore(fakeAppData(JSON.stringify({ geminiApiKey: 'k', other: 3 })).fetchFn, token, 'settings.json').get()).toEqual({ geminiApiKey: 'k', other: 3 })
    expect(await settingsStore(fakeAppData('not json').fetchFn, token, 'settings.json').get()).toEqual({})
    expect(await settingsStore(fakeAppData('[1, 2]').fetchFn, token, 'settings.json').get()).toEqual({})
    expect(await settingsStore(fakeAppData('null').fetchFn, token, 'settings.json').get()).toEqual({})
  })
  it('save-merge', async () => {
    const d = fakeAppData(JSON.stringify({ geminiApiKey: 'old-key', fromAnotherApp: { a: 1 } }))
    const s = settingsStore(d.fetchFn, token, 'settings.json')
    const written = await s.save({ geminiModel: 'default' }, NOW)
    expect(written).toEqual({ geminiApiKey: 'old-key', fromAnotherApp: { a: 1 }, geminiModel: 'default', version: 1, updatedAt: '2027-01-04T09:00:00.000Z' })
    const removed = await s.save({ geminiApiKey: null }, NOW)
    expect('geminiApiKey' in removed).toBe(false)
    expect(JSON.parse(d.content() ?? '{}')).toEqual(removed)
  })
  it('save-update', async () => {
    const d = fakeAppData(JSON.stringify({}))
    await settingsStore(d.fetchFn, token, 'settings.json').save({ geminiApiKey: 'new-key' }, NOW)
    const write = d.calls.find((c) => c.method === 'PATCH')
    expect(write?.url).toBe(DRIVE_UPLOAD + '/file-1?uploadType=media')
    expect(write?.headers['Content-Type']).toBe('application/json')
    expect(JSON.parse(write?.body ?? '{}').geminiApiKey).toBe('new-key')
  })
  it('save-create', async () => {
    const d = fakeAppData(null)
    const s = settingsStore(d.fetchFn, token, 'test-settings.json')
    await s.save({ geminiApiKey: 'new-key' }, NOW)
    const post = d.calls.find((c) => c.method === 'POST')
    expect(post?.url).toBe(DRIVE_UPLOAD + '?uploadType=multipart&fields=id')
    expect(post?.headers['Content-Type']).toMatch(/^multipart\/related; boundary=/)
    expect(post?.body).toContain(JSON.stringify({ name: 'test-settings.json', parents: ['appDataFolder'], mimeType: 'application/json' }))
    expect(await s.get()).toEqual({ geminiApiKey: 'new-key', version: 1, updatedAt: '2027-01-04T09:00:00.000Z' })
    expect(d.calls.filter((c) => c.url.startsWith(DRIVE_FILES + '?q='))).toHaveLength(1)
  })
  it('errors', async () => {
    const s = settingsStore(fakeAppData(null, 403).fetchFn, token, 'settings.json')
    await expect(s.get()).rejects.toThrow(/^Drive 403$/)
  })
  it('validate', async () => {
    const asked: Call[] = []
    const answer = (ok: boolean): FetchLike => async (url, init) => {
      asked.push({ url, method: init?.method ?? 'GET', headers: init?.headers ?? {}, body: '' })
      return { ok, status: ok ? 200 : 400, json: async () => ({}), text: async () => '' }
    }
    expect(await validateGeminiKey(answer(true), 'made-up-key')).toBe(true)
    expect(await validateGeminiKey(answer(false), 'made-up-key')).toBe(false)
    expect(asked[0].url).toBe(GEMINI_MODELS)
    expect(asked[0].url).not.toContain('made-up-key')
    expect(asked[0].headers).toEqual({ 'x-goog-api-key': 'made-up-key' })
    expect(await validateGeminiKey(async () => { throw new Error('offline') }, 'k')).toBe(false)
  })
})
