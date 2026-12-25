import { describe, expect, it } from 'vitest'
import type { FetchLike, FetchReply } from '../src/shared/driveStore.ts'
import { GRAPH_APP_FOLDER, oneDriveStore } from '../src/shared/oneDriveStore.ts'

type Call = { url: string; method: string; headers: Record<string, string>; body?: string }
const reply = (status: number, body: unknown): FetchReply => ({
  ok: status < 400,
  status,
  json: async () => body,
  text: async () => (typeof body === 'string' ? body : JSON.stringify(body)),
})
const DOWNLOAD = 'https://download.example.test/'

// A made-up OneDrive app folder that records every request. No real Microsoft calls.
function fakeOneDrive(files: Record<string, string>, failWith?: number) {
  const calls: Call[] = []
  const contents = new Map<string, string>(Object.entries(files))
  const fetchFn: FetchLike = async (url, init) => {
    const call: Call = { url, method: init?.method ?? 'GET', headers: init?.headers ?? {}, body: init?.body }
    calls.push(call)
    if (failWith !== undefined) return reply(failWith, {})
    if (url.startsWith(DOWNLOAD)) return reply(200, contents.get(decodeURIComponent(url.slice(DOWNLOAD.length))) ?? '')
    const rest = url.slice(GRAPH_APP_FOLDER.length)
    if (call.method === 'PUT' && rest.endsWith(':/content')) {
      const name = decodeURIComponent(rest.slice(0, -':/content'.length))
      contents.set(name, call.body ?? '')
      return reply(201, { id: 'id-' + name })
    }
    const name = decodeURIComponent(rest)
    if (!contents.has(name)) return reply(404, { error: { code: 'itemNotFound' } })
    return reply(200, { id: 'id-' + name, '@microsoft.graph.downloadUrl': DOWNLOAD + encodeURIComponent(name) })
  }
  return { fetchFn, calls, contents }
}

const token = async () => 'tok123'

describe('oneDriveStore', () => {
  it('onedrive-kind', () => {
    const s = oneDriveStore(fakeOneDrive({}).fetchFn, token)
    expect(s.kind).toBe('onedrive')
    expect(s.label).toBe('OneDrive')
  })
  it('onedrive-auth', async () => {
    const d = fakeOneDrive({ 'a.json': 'x' })
    const s = oneDriveStore(d.fetchFn, token)
    await s.read('a.json')
    await s.write('b.json', 'y')
    const graph = d.calls.filter((c) => c.url.startsWith(GRAPH_APP_FOLDER))
    expect(graph).toHaveLength(2)
    for (const c of graph) expect(c.headers.Authorization).toBe('Bearer tok123')
  })
  it('onedrive-read', async () => {
    const d = fakeOneDrive({ 'my plan.json': '{"tasks":[]}' })
    expect(await oneDriveStore(d.fetchFn, token).read('my plan.json')).toBe('{"tasks":[]}')
    expect(d.calls).toHaveLength(2)
    expect(d.calls[0]).toMatchObject({ url: GRAPH_APP_FOLDER + 'my%20plan.json', method: 'GET' })
    expect(d.calls[1]).toMatchObject({ url: DOWNLOAD + 'my%20plan.json', method: 'GET' })
    expect(d.calls[1].headers.Authorization).toBeUndefined()
  })
  it('onedrive-read-missing', async () => {
    const d = fakeOneDrive({})
    expect(await oneDriveStore(d.fetchFn, token).read('none.json')).toBeNull()
    expect(d.calls).toHaveLength(1)
  })
  it('onedrive-write', async () => {
    const d = fakeOneDrive({})
    await oneDriveStore(d.fetchFn, token).write('planner.json', '{"x":1}')
    expect(d.calls).toHaveLength(1)
    expect(d.calls[0]).toMatchObject({ url: GRAPH_APP_FOLDER + 'planner.json:/content', method: 'PUT', body: '{"x":1}' })
    expect(d.calls[0].headers['Content-Type']).toBe('application/json')
    expect(d.contents.get('planner.json')).toBe('{"x":1}')
  })
  it('onedrive-errors', async () => {
    const s = oneDriveStore(fakeOneDrive({ 'a.json': 'x' }, 403).fetchFn, token)
    await expect(s.read('a.json')).rejects.toThrow('OneDrive error 403')
    await expect(s.write('a.json', 'x')).rejects.toThrow('OneDrive error 403')
    const noLink: FetchLike = async () => reply(200, { id: 'id-a' })
    await expect(oneDriveStore(noLink, token).read('a.json')).rejects.toThrow('OneDrive gave no download link')
    const badDownload: FetchLike = async (url) => (url.startsWith(DOWNLOAD) ? reply(500, '') : reply(200, { '@microsoft.graph.downloadUrl': DOWNLOAD + 'a.json' }))
    await expect(oneDriveStore(badDownload, token).read('a.json')).rejects.toThrow('OneDrive error 500')
  })
})
