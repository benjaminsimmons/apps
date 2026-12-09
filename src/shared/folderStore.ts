import type { TextStore } from './storage.ts'

/** The parts of the browser's file and folder handles this file uses. */
export interface FileLike {
  text(): Promise<string>
}
export interface WritableLike {
  write(data: string): Promise<void>
  close(): Promise<void>
}
export interface FileHandleLike {
  getFile(): Promise<FileLike>
  createWritable(): Promise<WritableLike>
}
export interface FolderHandleLike {
  name: string
  getFileHandle(name: string, options?: { create?: boolean }): Promise<FileHandleLike>
}

export function folderStore(folder: FolderHandleLike): TextStore {
  return {
    kind: 'folder',
    label: `Folder: ${folder.name}`,
    async read(name) {
      try {
        const handle = await folder.getFileHandle(name)
        const file = await handle.getFile()
        return await file.text()
      } catch (err) {
        if (err instanceof Error && err.message === 'NotFoundError') {
          return null
        }
        throw err
      }
    },
    async write(name, text) {
      const handle = await folder.getFileHandle(name, { create: true })
      const writable = await handle.createWritable()
      await writable.write(text)
      await writable.close()
    }
  }
}

export function canPickFolder(win: object): boolean {
  return 'showDirectoryPicker' in win
}
