# shared folderAttachments.ts

**File:** `src/shared/folderAttachments.ts`
**Tests:** `tests/shared-folderAttachments.test.ts`
**Depends on:** `src/shared/attachments.ts`

## Purpose
Attachments in the folder the person chose for their data: `<chosen folder>/Planner attachments/<title> [<id>]/<file>`.

## Interface
```ts
import type { AttachmentStore } from './attachments.ts'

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
export function folderAttachments(folder: () => Promise<AttachDirHandle | null>, app: string, prefix: string, makeUrl: (file: Blob) => string): AttachmentStore
```

## Rules
- **folder-list**: `list` makes nothing and gives null until something is attached.
- **folder-add**: `add` makes `rootName(app, prefix)` and the record's `folderName` inside the chosen folder when missing, finds an existing one by `isFolderFor`, writes each file under `safeFileName`, and gives `ref` `<chosen folder name>/<root>/<record folder>`, `href` null (a browser cannot link to a folder on disk), and the files sorted by name, each with a link from `makeUrl`.
- **folder-closed**: when `folder()` gives null, throws `Press "Open the folder" at the top of the page, then attach the files again.`
- **folder-ref**: when `key.ref` is given, the record folder whose name is its last part is used first, so a repeating task's next copy keeps the same folder.

## Out of scope
Asking for the folder (the app does that), deleting files.

## Exact code
Tested in a scratch copy; the runner applies it.

```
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
  }
}
```
