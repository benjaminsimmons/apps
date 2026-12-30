import { describe, expect, it, vi } from 'vitest'
import { DRIVE_FILES, DRIVE_UPLOAD, driveStore, MADE_TWICE, type FetchLike, type FetchReply } from '../src/shared/driveStore.ts'

type Call = { url: string; method: string; headers: Record<string, string>; body?: string }
const reply = (status: number, body: unknown): FetchReply => ({
  ok: status < 400,
  status,
  json: async () => body,
  text: async () => (typeof body === 'string' ? body : JSON.stringify(body)),
})

function fakeDrive(existing: Record<string, string>, failWith?: number) {
  const calls: Call[] = []
  const contents = new Map<string, string>(Object.entries(existing).map(([name]) => [`id-${name}`, existing[name]]))
  const fetchFn: FetchLike = async (
    url: string,
    init?: { method?: string; headers?: Record<string, string>; body?: string },
  ) => {
    const call: Call = { url, method: init?.method ?? 'GET', headers: init?.headers ?? {}, body: init?.body }
    calls.push(call)
    if (failWith) return reply(failWith, {})
    if (url.startsWith(DRIVE_FILES + '?q=')) {
      const q = decodeURIComponent(url.slice((DRIVE_FILES + '?q=').length).split('&')[0])
      const name = /name='([^']*)'/.exec(q)?.[1] ?? ''
      return reply(200, { files: name in existing || contents.has(`id-${name}`) ? [{ id: `id-${name}` }] : [] })
    }
    if (call.method === 'POST' && url === DRIVE_UPLOAD + '?uploadType=multipart&fields=id') {
      const [, about, text] = (call.body ?? '').split('\r\n\r\n')
      const name = (JSON.parse(about.split('\r\n--')[0]) as { name: string }).name
      contents.set(`id-${name}`, text.slice(0, text.lastIndexOf('\r\n--')))
      return reply(200, { id: `id-${name}` })
    }
    if (call.method === 'PATCH' && url.startsWith(DRIVE_UPLOAD + '/')) {
      const id = url.slice(DRIVE_UPLOAD.length + 1).split('?')[0]
      contents.set(id, call.body ?? '')
      return reply(200, { id })
    }
    if (call.method === 'PATCH' && url.startsWith(DRIVE_FILES + '/')) return reply(200, {})
    if (url.endsWith('?alt=media')) {
      const id = url.slice(DRIVE_FILES.length + 1).split('?')[0]
      return reply(200, contents.get(id) ?? '')
    }
    return reply(404, {})
  }
  return { fetchFn, calls, contents }
}

const token = async () => 'tok123'

describe('driveStore', () => {
  it('drive-kind', () => {
    const s = driveStore(fakeDrive({}).fetchFn, token)
    expect(s.kind).toBe('drive')
    expect(s.label).toBe('Google Drive')
  })
  it('drive-auth', async () => {
    const d = fakeDrive({ 'a.json': 'x' })
    await driveStore(d.fetchFn, token).read('a.json')
    expect(d.calls.length).toBeGreaterThan(0)
    for (const c of d.calls) expect(c.headers.Authorization).toBe('Bearer tok123')
  })
  it('drive-find', async () => {
    const d = fakeDrive({ 'a.json': 'x' })
    await driveStore(d.fetchFn, token).read('a.json')
    expect(d.calls[0].url).toBe(DRIVE_FILES + '?q=' + encodeURIComponent("name='a.json' and 'me' in owners and trashed=false") + '&orderBy=modifiedTime%20desc&fields=files(id)')
    expect(d.calls[0].method).toBe('GET')
  })
  it('drive-read', async () => {
    const d = fakeDrive({ 'a.json': '{"a":1}' })
    const s = driveStore(d.fetchFn, token)
    expect(await s.read('a.json')).toBe('{"a":1}')
    expect(d.calls[1].url).toBe(DRIVE_FILES + '/id-a.json?alt=media')
    expect(await s.read('none.json')).toBeNull()
  })
  it('drive-write-existing', async () => {
    const d = fakeDrive({ 'a.json': 'old' })
    await driveStore(d.fetchFn, token).write('a.json', 'new')
    const patch = d.calls.find((c) => c.method === 'PATCH')
    expect(patch?.url).toBe(DRIVE_UPLOAD + '/id-a.json?uploadType=media')
    expect(patch?.body).toBe('new')
    expect(patch?.headers['Content-Type']).toBe('application/json')
    expect(d.calls.some((c) => c.method === 'POST')).toBe(false)
  })
  it('drive-write-new', async () => {
    const d = fakeDrive({})
    await driveStore(d.fetchFn, token).write('b.json', 'hello')
    const post = d.calls.find((c) => c.method === 'POST')
    expect(post?.url).toBe(DRIVE_UPLOAD + '?uploadType=multipart&fields=id')
    expect(post?.headers['Content-Type']).toMatch(/^multipart\/related; boundary=/)
    expect(d.calls.some((c) => c.method === 'PATCH'), 'made with its text in one go').toBe(false)
    expect(d.contents.get('id-b.json')).toBe('hello')
  })
  it('drive-made-twice: when another device made the file first, this one goes to the bin and the save fails, to be tried again', async () => {
    const d = fakeDrive({})
    const others = ['id-theirs', 'id-b.json']
    const fetchFn: FetchLike = async (url, init) => (url.includes('orderBy=createdTime') ? reply(200, { files: others.map((id) => ({ id })) }) : d.fetchFn(url, init))
    await expect(driveStore(fetchFn, token).write('b.json', 'mine')).rejects.toThrow(MADE_TWICE)
    expect(d.calls.at(-1)).toMatchObject({ url: DRIVE_FILES + '/id-b.json', method: 'PATCH', body: JSON.stringify({ trashed: true }) })
    others.reverse()
    d.contents.delete('id-b.json')
    await driveStore(fetchFn, token).write('b.json', 'mine')
    expect(d.contents.get('id-b.json'), 'made first, so it is kept').toBe('mine')
  })
  it('drive-one-device: two pages saving a new file at the same moment make only one', async () => {
    let last: Promise<unknown> = Promise.resolve()
    const request = (_name: string, _options: unknown, work: () => Promise<unknown>) => { const mine = last.then(work); last = mine.catch(() => undefined); return mine }
    vi.stubGlobal('navigator', { locks: { request } })
    const d = fakeDrive({})
    await Promise.all([driveStore(d.fetchFn, token).write('b.json', 'one'), driveStore(d.fetchFn, token).write('b.json', 'two')])
    vi.unstubAllGlobals()
    expect(d.calls.filter((c) => c.method === 'POST')).toHaveLength(1)
    expect(d.contents.get('id-b.json')).toBe('two')
  })
  it('drive-errors', async () => {
    const d = fakeDrive({}, 403)
    await expect(driveStore(d.fetchFn, token).read('a.json')).rejects.toThrow('Google Drive error 403')
  })
})
