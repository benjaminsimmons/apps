import { describe, expect, it } from 'vitest'
import { canPickFolder, folderStore, type FileHandleLike, type FolderHandleLike } from '../src/shared/folderStore.ts'

function fakeFolder(name: string) {
  const files = new Map<string, string>()
  const calls: string[] = []
  const folder: FolderHandleLike = {
    name,
    async getFileHandle(file: string, options?: { create?: boolean }): Promise<FileHandleLike> {
      calls.push(`getFileHandle ${file} ${options?.create ? 'create' : 'open'}`)
      if (!files.has(file) && !options?.create) throw new DOMException('A requested file or directory could not be found at the time an operation was processed.', 'NotFoundError')
      return {
        async getFile() {
          calls.push('getFile')
          return { text: async () => files.get(file) ?? '' }
        },
        async createWritable() {
          calls.push('createWritable')
          let buffer = ''
          return {
            write: async (data: string) => {
              calls.push('write')
              buffer += data
            },
            close: async () => {
              calls.push('close')
              files.set(file, buffer)
            },
          }
        },
      }
    },
  }
  return { folder, files, calls }
}

describe('folderStore', () => {
  it('folder-kind', () => {
    const s = folderStore(fakeFolder('Planner data').folder)
    expect(s.kind).toBe('folder')
    expect(s.label).toBe('Folder: Planner data')
  })
  it('folder-read', async () => {
    const f = fakeFolder('x')
    f.files.set('a.json', '{"a":1}')
    expect(await folderStore(f.folder).read('a.json')).toBe('{"a":1}')
    expect(f.calls).toEqual(['getFileHandle a.json open', 'getFile'])
  })
  it('folder-read-missing', async () => {
    expect(await folderStore(fakeFolder('x').folder).read('none.json')).toBeNull()
    const refused: FolderHandleLike = { name: 'y', getFileHandle: async () => { throw new DOMException('The request is not allowed.', 'NotAllowedError') } }
    await expect(folderStore(refused).read('a.json')).rejects.toThrow('The request is not allowed.')
  })
  it('folder-write', async () => {
    const f = fakeFolder('x')
    await folderStore(f.folder).write('a.json', 'hello')
    expect(f.calls).toEqual(['getFileHandle a.json create', 'createWritable', 'write', 'close'])
    expect(f.files.get('a.json')).toBe('hello')
  })
  it('can-pick-folder', () => {
    expect(canPickFolder({ showDirectoryPicker: () => null })).toBe(true)
    expect(canPickFolder({})).toBe(false)
  })
})
