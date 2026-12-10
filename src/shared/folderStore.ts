import type { TextStore } from './storage.ts'
import type { FileHandleLike, FolderHandleLike, FileLike, WritableLike } from './folderStore.ts'

export function folderStore(folder: FolderHandleLike): TextStore {
  return {
    kind: 'folder',
    label: `Folder: ${folder.name}`,
    async read(name) {
      let handle: FileHandleLike
      try {
        handle = await folder.getFileHandle(name)
      } catch (err) {
        if (err instanceof Error && err.name === 'NotFoundError') {
          return null
        }
        throw err
      }
      const file = await handle.getFile()
      return await file.text()
    },
    async write(name, text) {
      const handle = await folder.getFileHandle(name, { create: true })
      const writer = await handle.createWritable()
      await writer.write(text)
      await writer.close()
    }
  }
}

export function canPickFolder(win: object): boolean {
  return 'showDirectoryPicker' in win
}
