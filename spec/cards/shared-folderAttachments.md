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
- **folder-read** ("Planner: a readiness check with Gemini before Start work, in place of the spec card draft"): `read(key, file)` finds the record's folder the way `list` does, making nothing, and gives `getFile()` of the file named `file.name` in it. When there is no record folder, or the file is not in it (the browser's `NotFoundError`), it throws `<file name> is no longer in the folder.`; other errors pass through.

## Shape
The new member of the store, beside `list` and `add`; everything else in the file stays as it is:
```ts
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
```

## Out of scope
Asking for the folder (the app does that), deleting files.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
    },
  }
=======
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
>>>>>>> REPLACE
```
