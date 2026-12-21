import { describe, expect, it } from 'vitest'
import { driveAttachments, driveFolderId, driveFolderLink, folderName, isFolderFor, rootName, safeFileName, type UploadFetch } from '../src/shared/attachments.ts'

interface Call { url: string; method: string; headers: Record<string, string>; body?: string | Blob }

/** A made-up Drive: folders and files by id, answering the few requests the store makes. */
function fakeDrive() {
  const items: { id: string; name: string; parent: string | null; folder: boolean }[] = []
  const calls: Call[] = []
  let next = 0
  const reply = (body: unknown, headers: Record<string, string> = {}) =>
    Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(body), headers: { get: (n: string) => headers[n] ?? null } })
  const fetchFn: UploadFetch = async (url, init = {}) => {
    calls.push({ url, method: init.method ?? 'GET', headers: init.headers ?? {}, body: init.body })
    const u = new URL(url)
    if ((init.method ?? 'GET') === 'GET') {
      const q = u.searchParams.get('q') ?? ''
      const name = /name='([^']*)'/.exec(q)?.[1]
      const parent = /'([^']*)' in parents/.exec(q)?.[1]
      const folderOnly = q.includes('mimeType=')
      const found = items.filter((i) => (name === undefined || i.name === name) && (parent === undefined || i.parent === parent) && (!folderOnly || i.folder))
      return reply({ files: found.map((i) => ({ id: i.id, name: i.name, ...(!i.folder && { webViewLink: 'https://drive.google.com/file/d/' + i.id + '/view' }) })) })
    }
    if (u.searchParams.get('uploadType') === 'resumable') {
      const meta = JSON.parse(String(init.body)) as { name: string; parents: string[] }
      return reply({}, { Location: 'https://upload.example/session?name=' + encodeURIComponent(meta.name) + '&parent=' + meta.parents[0] })
    }
    if (u.hostname === 'upload.example') {
      items.push({ id: 'f' + next++, name: u.searchParams.get('name') ?? '', parent: u.searchParams.get('parent'), folder: false })
      return reply({ id: 'x' })
    }
    if (u.searchParams.get('uploadType') === 'multipart') {
      const text = await (init.body as Blob).text()
      const meta = JSON.parse(/\r\n\r\n(\{.*\})\r\n/.exec(text)?.[1] ?? '{}') as { name: string; parents: string[] }
      items.push({ id: 'f' + next++, name: meta.name, parent: meta.parents[0], folder: false })
      return reply({ id: 'x' })
    }
    const meta = JSON.parse(String(init.body)) as { name: string; parents?: string[] }
    const id = 'd' + next++
    items.push({ id, name: meta.name, parent: meta.parents?.[0] ?? null, folder: true })
    return reply({ id })
  }
  return { fetchFn, items, calls }
}

const token = () => Promise.resolve('tok')

describe('attachments', () => {
  it('names: the root folder per app and edition, and a record folder of its title then its id', () => {
    expect(rootName('Planner', '')).toBe('Planner attachments')
    expect(rootName('Planner', 'test-')).toBe('test-Planner attachments')
    expect(folderName({ id: 'a1', title: '  Fix: the "back" gate / fence\u0007 ' })).toBe('Fix the back gate fence [a1]')
    expect(folderName({ id: 'a1', title: '...' })).toBe('Untitled [a1]')
    expect(folderName({ id: 'a1', title: 'x'.repeat(90) })).toBe('x'.repeat(60) + ' [a1]')
    expect(isFolderFor('Old title [a1]', 'a1')).toBe(true)
    expect(isFolderFor('Old title [a12]', 'a1')).toBe(false)
    expect(safeFileName('a/b:c.pdf')).toBe('a b c.pdf')
    expect(safeFileName('')).toBe('file')
  })
  it('drive-list: nothing until files are attached', async () => {
    const drive = fakeDrive()
    expect(await driveAttachments(drive.fetchFn, token, 'Planner', '').list({ id: 'a1', title: 'Gate' })).toBeNull()
    expect(drive.calls.every((c) => c.method === 'GET' && c.headers.Authorization === 'Bearer tok')).toBe(true)
  })
  it('drive-add: makes the root and the record folder once, uploads, and gives the folder link and files', async () => {
    const drive = fakeDrive()
    const store = driveAttachments(drive.fetchFn, token, 'Planner', 'test-')
    const first = await store.add({ id: 'a1', title: 'Gate' }, [new File(['quote'], 'quote.pdf', { type: 'application/pdf' })])
    const root = drive.items.find((i) => i.name === 'test-Planner attachments')
    const folder = drive.items.find((i) => i.name === 'Gate [a1]')
    expect(root?.parent).toBeNull()
    expect(folder?.parent).toBe(root?.id)
    expect(first.ref).toBe(driveFolderLink(folder?.id ?? ''))
    expect(first.href).toBe(first.ref)
    expect(first.files.map((f) => f.name)).toEqual(['quote.pdf'])
    expect(first.files[0].href).toMatch(/^https:\/\/drive\.google\.com\/file\/d\//)
    // A new title still finds the same folder by the id.
    const second = await store.add({ id: 'a1', title: 'Back gate' }, [new File(['photo'], 'photo.jpg')])
    expect(second.ref).toBe(first.ref)
    expect(drive.items.filter((i) => i.folder)).toHaveLength(2)
    expect((await store.list({ id: 'a1', title: 'Back gate' }))?.files.map((f) => f.name)).toEqual(['quote.pdf', 'photo.jpg'])
  })
  it('drive-large: a file over 5 MB goes in two requests', async () => {
    const drive = fakeDrive()
    const big = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'scan.tif')
    const folder = await driveAttachments(drive.fetchFn, token, 'Planner', '').add({ id: 'a1', title: 'Gate' }, [big])
    expect(folder.files.map((f) => f.name)).toEqual(['scan.tif'])
    expect(drive.calls.some((c) => c.url.includes('uploadType=resumable'))).toBe(true)
    expect(drive.calls.some((c) => c.method === 'PUT' && c.body === big)).toBe(true)
  })
  it('drive-ref: a record that already points to a folder (a repeating task\'s next copy) uses it, not a new one', async () => {
    const drive = fakeDrive()
    const store = driveAttachments(drive.fetchFn, token, 'Planner', '')
    const first = await store.add({ id: 'a1', title: 'Gate' }, [new File(['quote'], 'quote.pdf')])
    expect(driveFolderId(first.ref)).toBe(drive.items.find((i) => i.name === 'Gate [a1]')?.id)
    expect(driveFolderId('https://example.com/x')).toBeNull()
    expect((await store.list({ id: 'a2', title: 'Gate', ref: first.ref }))?.files.map((f) => f.name)).toEqual(['quote.pdf'])
    await store.add({ id: 'a2', title: 'Gate', ref: first.ref }, [new File(['b'], 'b.txt')])
    expect(drive.items.filter((i) => i.folder)).toHaveLength(2)
  })
  it('drive-error: a failed request says so, and a run-out sign-in says to sign in again', async () => {
    const failing = (status: number): UploadFetch => () => Promise.resolve({ ok: false, status, json: () => Promise.resolve({}), headers: { get: () => null } })
    await expect(driveAttachments(failing(403), token, 'Planner', '').list({ id: 'a1', title: 'Gate' })).rejects.toThrow('Google Drive error 403 while attaching files.')
    await expect(driveAttachments(failing(401), token, 'Planner', '').list({ id: 'a1', title: 'Gate' })).rejects.toThrow('Your Google Drive sign-in has run out. Sign in again to attach files.')
  })
})
