# shared attachments.ts

**File:** `src/shared/attachments.ts`
**Tests:** `tests/shared-attachments.test.ts`, `tests/shared-attachments-read.test.ts`
**Depends on:** none

## Purpose
Files kept beside a record (a Planner task) in a folder of their own, named after the record, so they can be found and linked to from outside the app. Holds the naming rules, the store interface, and the Google Drive store.

## Interface
```ts
export interface AttachedFile { name: string; href: string }
export interface AttachmentFolder { ref: string; href: string | null; files: AttachedFile[] }
export interface AttachmentKey { id: string; title: string; ref?: string }
export interface AttachmentStore {
  label: string
  list(key: AttachmentKey): Promise<AttachmentFolder | null>
  add(key: AttachmentKey, files: File[]): Promise<AttachmentFolder>
  /** The contents of one of the record's files, as `list` gave it; left out by a store that cannot read files back. */
  read?(key: AttachmentKey, file: AttachedFile): Promise<Blob>
}
export const rootName = (app: string, prefix: string): string => prefix + app + ' attachments'
export function folderName(key: AttachmentKey): string
export const isFolderFor = (name: string, id: string): boolean => name.endsWith('[' + id + ']')
export function safeFileName(name: string): string
export interface UploadReply { ok: boolean; status: number; json(): Promise<unknown>; blob?(): Promise<Blob>; headers: { get(name: string): string | null } }
export type UploadFetch = (url: string, init?: { method?: string; headers?: Record<string, string>; body?: string | Blob }) => Promise<UploadReply>
export const driveFolderLink = (id: string): string => 'https://drive.google.com/drive/folders/' + id
export const driveFolderId = (ref: string | undefined): string | null
export const driveFileId = (href: string): string | null
export function driveAttachments(fetchFn: UploadFetch, getToken: () => Promise<string>, app: string, prefix: string): AttachmentStore
```

## Rules
- **names**: the root folder is `Planner attachments` (`test-Planner attachments` in the test version). A record's folder is its title, with `\ / : * ? " < > |` and control characters made spaces, spaces collapsed, leading dots dropped, cut to 60 characters (`Untitled` when nothing is left), then ` [<id>]`. It is found again by the id alone, so renaming the record keeps its folder. File names are cleaned the same way (`file` when nothing is left).
- **drive-list**: `list` makes nothing and gives null until something is attached. Every request sends `Authorization: Bearer <token>`.
- **drive-add**: `add` finds or makes the root folder (owned by the person) and the record's folder inside it, uploads each file into it, and gives the folder: `ref` and `href` both its `https://drive.google.com/drive/folders/<id>` link, and its files by name, each with its Drive link.
- **drive-large**: a file up to 5 MB goes in one multipart request; a larger one in a resumable upload (a first request, then a PUT to its Location).
- **drive-ref**: when `key.ref` is a Drive folder link (`driveFolderId`), that folder is used first, so a repeating task's next copy keeps the same folder.
- **drive-error**: a 401 throws `Your Google Drive sign-in has run out. Sign in again to attach files.`; any other failed request throws `Google Drive error <status> while attaching files.`
- **drive-file-id** ("Planner: a readiness check with Gemini before Start work, in place of the spec card draft"): `driveFileId(href)` is the id in an address starting `https://drive.google.com/file/d/<id>` (`[\w-]+`), whatever follows it. Example: `driveFileId('https://drive.google.com/file/d/f1_x-9/view?usp=drivesdk')` is `'f1_x-9'`. Null for any other address, a folder link included.
- **drive-read**: `read(key, file)` takes the id from `file.href` with `driveFileId` and sends one GET to `https://www.googleapis.com/drive/v3/files/<id>?alt=media` through the same request helper as every other request (so the sign-in header and **drive-error** apply), and gives the reply's `blob()`. When the href holds no file id it throws `Google Drive did not send <file name>.` and sends nothing; when the reply has no `blob` it throws the same message.
- Needs only the app's own files (the drive.file scope): Planner made every file it reads back.

## Shape
The new member of the store, beside `list` and `add`; everything else in the file stays as it is:
```ts
async read(_key, file) {
  const id = driveFileId(file.href)
  if (id === null) throw new Error('Google Drive did not send ' + file.name + '.')
  const reply = await call(FILES + '/' + id + '?alt=media')
  if (reply.blob === undefined) throw new Error('Google Drive did not send ' + file.name + '.')
  return reply.blob()
},
```

## Out of scope
Deleting or renaming attached files (done in Drive itself), the local folder store (`folderAttachments.ts`), reading Google Docs, Sheets or Slides (they have no contents to download).

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
  add(key: AttachmentKey, files: File[]): Promise<AttachmentFolder>
}
=======
  add(key: AttachmentKey, files: File[]): Promise<AttachmentFolder>
  /** The contents of one of the record's files, as `list` gave it; left out by a store that cannot read files back. */
  read?(key: AttachmentKey, file: AttachedFile): Promise<Blob>
}
>>>>>>> REPLACE
<<<<<<< SEARCH
  json(): Promise<unknown>
  headers: { get(name: string): string | null }
=======
  json(): Promise<unknown>
  blob?(): Promise<Blob>
  headers: { get(name: string): string | null }
>>>>>>> REPLACE
<<<<<<< SEARCH
export const driveFolderId = (ref: string | undefined): string | null => /^https:\/\/drive\.google\.com\/drive\/folders\/([\w-]+)$/.exec(ref ?? '')?.[1] ?? null
const quoted = (text: string) => "'" + text.replaceAll('\\', '\\\\').replaceAll("'", "\\'") + "'"
=======
export const driveFolderId = (ref: string | undefined): string | null => /^https:\/\/drive\.google\.com\/drive\/folders\/([\w-]+)$/.exec(ref ?? '')?.[1] ?? null
/** The file id in a Drive file link, whatever follows it, or null. */
export const driveFileId = (href: string): string | null => /^https:\/\/drive\.google\.com\/file\/d\/([\w-]+)/.exec(href)?.[1] ?? null
const quoted = (text: string) => "'" + text.replaceAll('\\', '\\\\').replaceAll("'", "\\'") + "'"
>>>>>>> REPLACE
<<<<<<< SEARCH
    },
  }
=======
    },
    async read(_key, file) {
      const id = driveFileId(file.href)
      if (id === null) throw new Error('Google Drive did not send ' + file.name + '.')
      const reply = await call(FILES + '/' + id + '?alt=media')
      if (reply.blob === undefined) throw new Error('Google Drive did not send ' + file.name + '.')
      return reply.blob()
    },
  }
>>>>>>> REPLACE
```
