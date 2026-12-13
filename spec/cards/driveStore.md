# driveStore.ts

**File:** `src/shared/driveStore.ts`
**Tests:** `tests/driveStore.test.ts`
**Depends on:** `src/shared/storage.ts`

## Purpose
Keeps an app's files in the user's own Google Drive, through Google's Drive web API, so data
syncs between their phone and computer. It only sees files this app created.

## Interface
```ts
import type { TextStore } from './storage.ts'

export interface FetchReply {
  ok: boolean
  status: number
  json(): Promise<unknown>
  text(): Promise<string>
}
export type FetchLike = (
  url: string,
  init?: { method?: string; headers?: Record<string, string>; body?: string },
) => Promise<FetchReply>

export const DRIVE_FILES = 'https://www.googleapis.com/drive/v3/files'
export const DRIVE_UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files'

export function driveStore(fetchFn: FetchLike, getToken: () => Promise<string>): TextStore
```

## Rules
- **drive-kind**: `kind` is `'drive'` and `label` is `'Google Drive'`.
- **drive-auth**: every request has the header `Authorization` set to `'Bearer '` followed by the token from `getToken()`.
- **drive-find**: to find a file named `name`, it sends a GET to `DRIVE_FILES + '?q=' + encodeURIComponent("name='" + name + "' and 'me' in owners and trashed=false") + '&fields=files(id)'`. Only the user's own files match: a file someone else shared with them, and that they picked for sharing (#282 (Apps: share an app with another person through Google Drive, merged automatically)), has the same name but is never read or written here. The reply's JSON is `{ files: [{ id: string }] }`; the first file's id is used. An empty `files` array means there is no such file.
- **drive-read**: `read(name)` resolves to `null` when there is no such file. Otherwise it sends a GET to `DRIVE_FILES + '/' + id + '?alt=media'` and resolves to that reply's `text()`.
- **drive-write-existing**: `write(name, text)` for a file that exists sends a PATCH to `DRIVE_UPLOAD + '/' + id + '?uploadType=media'` with `text` as the body and the header `Content-Type` `'application/json'`.
- **drive-write-new**: for a file that does not exist, it first sends a POST to `DRIVE_FILES` with the header `Content-Type` `'application/json'` and the body `JSON.stringify({ name, mimeType: 'application/json' })`; the reply's JSON is `{ id: string }`. Then it sends the PATCH above to that id.
- **drive-errors**: when any reply has `ok` false, the call rejects with an `Error` whose message is `'Google Drive error '` followed by the status. Example: status 403 gives `'Google Drive error 403'`.

## Out of scope
Signing in (another file), folders inside Drive, sharing (`src/shared/sharing.ts`), paging through results.
