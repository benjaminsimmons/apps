import { describe, expect, it } from 'vitest'
import { folderAttachments, type AttachDirHandle, type AttachFileHandle } from '../src/shared/folderAttachments.ts'

/** A made-up folder on disk, kept in memory. */
function fakeDir(name: string): AttachDirHandle & { dirs: Map<string, AttachDirHandle>; files: Map<string, Blob> } {
  const dirs = new Map<string, AttachDirHandle>()
  const files = new Map<string, Blob>()
  const notFound = () => Object.assign(new Error('missing'), { name: 'NotFoundError' })
  return {
    name, dirs, files,
    getDirectoryHandle(n, options) {
      if (!dirs.has(n)) { if (options?.create !== true) return Promise.reject(notFound()); dirs.set(n, fakeDir(n)) }
      return Promise.resolve(dirs.get(n) as AttachDirHandle)
    },
    getFileHandle(n, options) {
      if (!files.has(n) && options?.create !== true) return Promise.reject(notFound())
      const handle: AttachFileHandle = {
        getFile: () => Promise.resolve(files.get(n) ?? new Blob([])),
        createWritable: () => Promise.resolve({ write: (data: Blob) => { files.set(n, data); return Promise.resolve() }, close: () => Promise.resolve() }),
      }
      return Promise.resolve(handle)
    },
    async *values() {
      for (const d of dirs.keys()) yield { kind: 'directory' as const, name: d }
      for (const f of files.keys()) yield { kind: 'file' as const, name: f }
    },
  }
}

const url = (file: Blob) => 'blob:' + file.size

describe('folder attachments', () => {
  it('folder-list: nothing until files are attached', async () => {
    const top = fakeDir('Home')
    expect(await folderAttachments(() => Promise.resolve(top), 'Planner', '', url).list({ id: 'a1', title: 'Gate' })).toBeNull()
    expect(top.dirs.size).toBe(0)
  })
  it('folder-add: files go in Planner attachments/<title> [<id>], found again by the id', async () => {
    const top = fakeDir('Home')
    const store = folderAttachments(() => Promise.resolve(top), 'Planner', 'test-', url)
    const first = await store.add({ id: 'a1', title: 'Gate' }, [new File(['quote'], 'quote.pdf')])
    expect(first).toEqual({ ref: 'Home/test-Planner attachments/Gate [a1]', href: null, files: [{ name: 'quote.pdf', href: 'blob:5' }] })
    const second = await store.add({ id: 'a1', title: 'Back gate' }, [new File(['ab'], 'a:b.txt')])
    expect(second.ref).toBe(first.ref)
    expect((await store.list({ id: 'a1', title: 'Back gate' }))?.files.map((f) => f.name)).toEqual(['a b.txt', 'quote.pdf'])
  })
  it('folder-ref: a record that already points to a folder (a repeating task\'s next copy) uses it', async () => {
    const top = fakeDir('Home')
    const store = folderAttachments(() => Promise.resolve(top), 'Planner', '', url)
    const first = await store.add({ id: 'a1', title: 'Gate' }, [new File(['quote'], 'quote.pdf')])
    const next = await store.list({ id: 'a2', title: 'Gate', ref: first.ref })
    expect(next?.ref).toBe(first.ref)
    expect((await store.add({ id: 'a2', title: 'Gate', ref: first.ref }, [new File(['b'], 'b.txt')])).ref).toBe(first.ref)
  })
  it('folder-closed: asks for the folder to be opened again', async () => {
    const store = folderAttachments(() => Promise.resolve(null), 'Planner', '', url)
    await expect(store.add({ id: 'a1', title: 'Gate' }, [])).rejects.toThrow('Press "Open the folder" at the top of the page, then attach the files again.')
  })
  it('folder-read: a record\'s file is read back by name; a missing file or folder says so ("Planner: a readiness check with Gemini before Start work, in place of the spec card draft")', async () => {
    const top = fakeDir('Home')
    const store = folderAttachments(() => Promise.resolve(top), 'Planner', '', url)
    const folder = await store.add({ id: 'a1', title: 'Gate' }, [new File(['quote'], 'quote.pdf')])
    expect(store.read).toBeDefined()
    const blob = await store.read?.({ id: 'a1', title: 'Gate' }, folder.files[0])
    expect(await blob?.text()).toBe('quote')
    await expect(store.read?.({ id: 'a1', title: 'Gate' }, { name: 'gone.png', href: 'blob:0' })).rejects.toThrow('gone.png is no longer in the folder.')
    await expect(store.read?.({ id: 'b2', title: 'Other' }, folder.files[0])).rejects.toThrow('quote.pdf is no longer in the folder.')
  })
})
