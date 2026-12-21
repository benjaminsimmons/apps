# shared attachments.ts

**File:** `src/shared/attachments.ts`
**Tests:** `tests/shared-attachments.test.ts`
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
}
export const rootName = (app: string, prefix: string): string => prefix + app + ' attachments'
export function folderName(key: AttachmentKey): string
export const isFolderFor = (name: string, id: string): boolean => name.endsWith('[' + id + ']')
export function safeFileName(name: string): string
export interface UploadReply { ok: boolean; status: number; json(): Promise<unknown>; headers: { get(name: string): string | null } }
export type UploadFetch = (url: string, init?: { method?: string; headers?: Record<string, string>; body?: string | Blob }) => Promise<UploadReply>
export const driveFolderLink = (id: string): string => 'https://drive.google.com/drive/folders/' + id
export const driveFolderId = (ref: string | undefined): string | null
export function driveAttachments(fetchFn: UploadFetch, getToken: () => Promise<string>, app: string, prefix: string): AttachmentStore
```

## Rules
- **names**: the root folder is `Planner attachments` (`test-Planner attachments` in the test version). A record's folder is its title, with `\ / : * ? " < > |` and control characters made spaces, spaces collapsed, leading dots dropped, cut to 60 characters (`Untitled` when nothing is left), then ` [<id>]`. It is found again by the id alone, so renaming the record keeps its folder. File names are cleaned the same way (`file` when nothing is left).
- **drive-list**: `list` makes nothing and gives null until something is attached. Every request sends `Authorization: Bearer <token>`.
- **drive-add**: `add` finds or makes the root folder (owned by the person) and the record's folder inside it, uploads each file into it, and gives the folder: `ref` and `href` both its `https://drive.google.com/drive/folders/<id>` link, and its files by name, each with its Drive link.
- **drive-large**: a file up to 5 MB goes in one multipart request; a larger one in a resumable upload (a first request, then a PUT to its Location).
- **drive-ref**: when `key.ref` is a Drive folder link (`driveFolderId`), that folder is used first, so a repeating task's next copy keeps the same folder.
- **drive-error**: a 401 throws `Your Google Drive sign-in has run out. Sign in again to attach files.`; any other failed request throws `Google Drive error <status> while attaching files.`
- Needs only the app's own files (the drive.file scope).

## Out of scope
Deleting or renaming attached files (done in Drive itself), the local folder store (`folderAttachments.ts`).

## Exact code
Tested in a scratch copy; the runner applies it.

```
/** Files kept beside a record, in a folder of their own named after it, so they can be found and linked to from outside the app too. */

/** One attached file: its name and an address that opens it. */
export interface AttachedFile {
  name: string
  href: string
}

/** A record's folder: what a field saves (a link, or a path inside the chosen folder), an address that opens it (null when the browser cannot link to it), and its files by name. */
export interface AttachmentFolder {
  ref: string
  href: string | null
  files: AttachedFile[]
}

/** Which record the files belong to. The id finds the folder again after the title changes. `ref` is the folder the record already points to, if any: a repeating task's next copy has a new id and keeps its files that way. */
export interface AttachmentKey {
  id: string
  title: string
  ref?: string
}

/** Where attached files are kept. */
export interface AttachmentStore {
  /** Shown to the person, for example `Google Drive`. */
  label: string
  /** The record's folder and its files, or null when nothing has been attached yet. */
  list(key: AttachmentKey): Promise<AttachmentFolder | null>
  /** Puts the files in the record's folder, making it first if need be, and gives the folder afterwards. */
  add(key: AttachmentKey, files: File[]): Promise<AttachmentFolder>
}

/** The folder every app's attachments go in, such as `Planner attachments`; the test version's start `test-`. */
export const rootName = (app: string, prefix: string): string => prefix + app + ' attachments'

/** A name with the characters Windows, Macs and Drive refuse (and control characters) made spaces, and no leading dots. */
function clean(name: string): string {
  const kept = Array.from(name, (c) => (c.charCodeAt(0) < 32 || '\\/:*?"<>|'.includes(c) ? ' ' : c)).join('')
  return kept.replace(/\s+/g, ' ').trim().replace(/^\.+/, '').trim()
}

/** A record's folder name: its title made safe for any computer, then its id in brackets, so the folder reads well and is found again by the id. */
export function folderName(key: AttachmentKey): string {
  const title = clean(key.title).slice(0, 60).trim()
  return (title === '' ? 'Untitled' : title) + ' [' + key.id + ']'
}

/** True when `name` is the folder of the record with this id, whatever its title was then. */
export const isFolderFor = (name: string, id: string): boolean => name.endsWith('[' + id + ']')

/** A file name made safe to write, keeping its extension. */
export function safeFileName(name: string): string {
  const safe = clean(name)
  return safe === '' ? 'file' : safe.slice(-120)
}

/** The parts of the browser's `fetch` the Drive store uses: a body can be a file, and a reply has headers. */
export interface UploadReply {
  ok: boolean
  status: number
  json(): Promise<unknown>
  headers: { get(name: string): string | null }
}
export type UploadFetch = (url: string, init?: { method?: string; headers?: Record<string, string>; body?: string | Blob }) => Promise<UploadReply>

const FILES = 'https://www.googleapis.com/drive/v3/files'
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files'
const FOLDER = 'application/vnd.google-apps.folder'
/** Drive takes a file in one request up to 5 MB; larger ones are sent in a second request to an upload address. */
const ONE_REQUEST = 5 * 1024 * 1024
export const driveFolderLink = (id: string): string => 'https://drive.google.com/drive/folders/' + id
/** The folder id in a Drive folder link, or null. */
export const driveFolderId = (ref: string | undefined): string | null => /^https:\/\/drive\.google\.com\/drive\/folders\/([\w-]+)$/.exec(ref ?? '')?.[1] ?? null
const quoted = (text: string) => "'" + text.replaceAll('\\', '\\\\').replaceAll("'", "\\'") + "'"

interface DriveFile { id: string; name: string; webViewLink?: string }

/** Attachments in the person's Google Drive: `<prefix>Planner attachments/<title> [<id>]/<file>`. Needs only the app's own files (drive.file). */
export function driveAttachments(fetchFn: UploadFetch, getToken: () => Promise<string>, app: string, prefix: string): AttachmentStore {
  const call = async (url: string, init: { method?: string; headers?: Record<string, string>; body?: string | Blob } = {}) => {
    const reply = await fetchFn(url, { ...init, headers: { Authorization: 'Bearer ' + await getToken(), ...init.headers } })
    if (reply.status === 401) throw new Error('Your Google Drive sign-in has run out. Sign in again to attach files.')
    if (!reply.ok) throw new Error('Google Drive error ' + reply.status + ' while attaching files.')
    return reply
  }
  const search = async (q: string): Promise<DriveFile[]> => {
    const reply = await call(FILES + '?q=' + encodeURIComponent(q + ' and trashed=false') + '&fields=' + encodeURIComponent('files(id,name,webViewLink)') + '&orderBy=name&pageSize=1000')
    return ((await reply.json()) as { files?: DriveFile[] }).files ?? []
  }
  const makeFolder = async (name: string, parent: string | null): Promise<string> => {
    const reply = await call(FILES + '?fields=id', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, mimeType: FOLDER, ...(parent !== null && { parents: [parent] }) }) })
    return ((await reply.json()) as { id: string }).id
  }
  const root = async (create: boolean): Promise<string | null> => {
    const found = await search('name=' + quoted(rootName(app, prefix)) + " and mimeType='" + FOLDER + "' and 'me' in owners")
    if (found.length > 0) return found[0].id
    return create ? makeFolder(rootName(app, prefix), null) : null
  }
  const folderOf = async (key: AttachmentKey, create: boolean): Promise<string | null> => {
    const top = await root(create)
    if (top === null) return null
    const folders = await search(quoted(top) + " in parents and mimeType='" + FOLDER + "'")
    const found = folders.find((f) => f.id === driveFolderId(key.ref)) ?? folders.find((f) => isFolderFor(f.name, key.id))
    if (found !== undefined) return found.id
    return create ? makeFolder(folderName(key), top) : null
  }
  const contents = async (id: string): Promise<AttachmentFolder> => ({
    ref: driveFolderLink(id), href: driveFolderLink(id),
    files: (await search(quoted(id) + ' in parents')).map((f) => ({ name: f.name, href: f.webViewLink ?? 'https://drive.google.com/file/d/' + f.id + '/view' })),
  })
  const upload = async (folder: string, file: File) => {
    const meta = JSON.stringify({ name: safeFileName(file.name), parents: [folder] })
    const type = file.type === '' ? 'application/octet-stream' : file.type
    if (file.size <= ONE_REQUEST) {
      const boundary = 'attachment' + Date.now().toString(36)
      const body = new Blob(['--' + boundary + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + meta + '\r\n--' + boundary + '\r\nContent-Type: ' + type + '\r\n\r\n', file, '\r\n--' + boundary + '--'])
      await call(UPLOAD + '?uploadType=multipart&fields=id', { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + boundary }, body })
      return
    }
    const start = await call(UPLOAD + '?uploadType=resumable&fields=id', { method: 'POST', headers: { 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': type }, body: meta })
    const where = start.headers.get('Location')
    if (where === null) throw new Error('Google Drive did not take ' + file.name + '. Try again.')
    await call(where, { method: 'PUT', headers: { 'Content-Type': type }, body: file })
  }
  return {
    label: 'Google Drive',
    async list(key) {
      const id = await folderOf(key, false)
      return id === null ? null : contents(id)
    },
    async add(key, files) {
      const id = await folderOf(key, true)
      if (id === null) throw new Error('Google Drive did not make the folder. Try again.')
      for (const file of files) await upload(id, file)
      return contents(id)
    },
  }
}
```
