import type { AttachmentFolder, AttachmentKey, AttachmentStore } from './attachments.ts'
import { folderName, isFolderFor, rootName, safeFileName } from './attachments.ts'

/** The parts of the browser's folder handles this file uses. */
export interface AttachFileHandle {
  getFile(): Promise<Blob>
  createWritable(): Promise<{ write(data: Blob): Promise<void>; close(): Promise<void> }>
}
export interface AttachDirHandle {
  name: string
  getDirectoryHandle(name: string, options?: { create?: boolean }): Promise<AttachDirHandle>
  getFileHandle(name: string, options?: { create?: boolean }): Promise<AttachFileHandle>
  values(): AsyncIterable<{ kind: 'file' | 'directory'; name: string }>
}

async function entries(dir: AttachDirHandle, kind: 'file' | 'directory'): Promise<string[]> {
  const names: string[] = []
  for await (const entry of dir.values()) if (entry.kind === kind) names.push(entry.name)
  return names.sort((a, b) => a.localeCompare(b))
}

/** Attachments in the folder the person chose: `<chosen folder>/<prefix>Planner attachments/<title> [<id>]/<file>`. `folder` gives the chosen folder, or null when the browser needs the person's OK to open it again. A file opens through a link the browser makes; the folder itself cannot be linked to. */
export function folderAttachments(folder: () => Promise<AttachDirHandle | null>, app: string, prefix: string, makeUrl: (file: Blob) => string): AttachmentStore {
  const chosen = async () => {
    const dir = await folder()
    if (dir === null) throw new Error('Press "Open the folder" at the top of the page, then attach the files again.')
    return dir
  }
  const recordDir = async (key: AttachmentKey, create: boolean): Promise<{ dir: AttachDirHandle; path: string } | null> => {
    const top = await chosen()
    const root = rootName(app, prefix)
    let rootDir: AttachDirHandle
    try {
      rootDir = await top.getDirectoryHandle(root, { create })
    } catch (e) {
      if (!create && e instanceof Error && e.name === 'NotFoundError') return null
      throw e
    }
    const names = await entries(rootDir, 'directory')
    const kept = key.ref?.split('/').pop()
    const name = names.find((n) => n === kept) ?? names.find((n) => isFolderFor(n, key.id)) ?? (create ? folderName(key) : null)
    if (name === null) return null
    return { dir: await rootDir.getDirectoryHandle(name, { create }), path: top.name + '/' + root + '/' + name }
  }
  const contents = async (dir: AttachDirHandle, path: string): Promise<AttachmentFolder> => {
    const files = await Promise.all((await entries(dir, 'file')).map(async (name) => ({ name, href: makeUrl(await (await dir.getFileHandle(name)).getFile()) })))
    return { ref: path, href: null, files }
  }
  return {
    label: 'your folder',
    async list(key) {
      const found = await recordDir(key, false)
      return found === null ? null : contents(found.dir, found.path)
    },
    async add(key, files) {
      const found = await recordDir(key, true)
      if (found === null) throw new Error('The folder could not be made. Try again.')
      for (const file of files) {
        const writer = await (await found.dir.getFileHandle(safeFileName(file.name), { create: true })).createWritable()
        await writer.write(file)
        await writer.close()
      }
      return contents(found.dir, found.path)
    },
    async read(key, file) {
      const found = await recordDir(key, false)
      if (found === null) throw new Error(file.name + ' is no longer in the folder.')
      try {
        return await (await found.dir.getFileHandle(file.name)).getFile()
      } catch (e) {
        if (e instanceof Error && e.name === 'NotFoundError') throw new Error(file.name + ' is no longer in the folder.', { cause: e })
        throw e
      }
    },
  }
}
