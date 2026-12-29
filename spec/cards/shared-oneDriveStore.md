# shared oneDriveStore.ts

**File:** `src/shared/oneDriveStore.ts`
**Tests:** `tests/shared-oneDriveStore.test.ts`
**Depends on:** `src/shared/storage.ts`, `src/shared/driveStore.ts`

## Purpose
Keeps an app's files in the person's own OneDrive, through Microsoft Graph, so their iPhone and their computers
share them. It can only reach the apps' own folder (OneDrive's `Apps` folder for this app), nothing else in their OneDrive.

## Interface
```ts
import type { TextStore } from './storage.ts'
import type { FetchLike } from './driveStore.ts'

/** The apps' own folder in the signed-in person's OneDrive; a file's name follows, then `:/content` to upload. */
export const GRAPH_APP_FOLDER = 'https://graph.microsoft.com/v1.0/me/drive/special/approot:/'

export function oneDriveStore(fetchFn: FetchLike, getToken: () => Promise<string>): TextStore
```

## Rules
- **onedrive-kind**: `kind` is `'onedrive'` and `label` is `'OneDrive'`.
- **onedrive-auth**: every request to `GRAPH_APP_FOLDER` has the header `Authorization` set to `'Bearer '` followed by the token from `getToken()`.
- **onedrive-read**: `read(name)` sends a GET to `GRAPH_APP_FOLDER + encodeURIComponent(name)`. The reply's JSON holds the file's download link as the string property `'@microsoft.graph.downloadUrl'`. It then calls `fetchFn(link)` with that link and no second argument (no `Authorization` header: the link is already signed, and a browser will not follow OneDrive's redirect with the header), and resolves to that reply's `text()`. Example: `read('my plan.json')` first asks for `GRAPH_APP_FOLDER + 'my%20plan.json'`.
- **onedrive-read-missing**: when the first reply's `status` is 404, `read` resolves to `null` without a second request. This check comes before the error check below.
- **onedrive-write**: `write(name, text)` sends one PUT to `GRAPH_APP_FOLDER + encodeURIComponent(name) + ':/content'`, with `text` as the body and the header `Content-Type` `'application/json'` beside `Authorization`. This makes the file when it is new and replaces it otherwise.
- **onedrive-errors**: when any reply (the item, the download or the upload) has `ok` false, the call rejects with an `Error` whose message is `'OneDrive error '` followed by the status. Example: status 403 gives `'OneDrive error 403'`. When the item's JSON has no string `'@microsoft.graph.downloadUrl'`, `read` rejects with `new Error('OneDrive gave no download link')`.

## Out of scope
Signing in (`src/shared/oneDriveSignIn.ts`), name prefixes for the test version (`namedStore`), folders inside the app folder, files bigger than 4 MB, attachments, sharing.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { TextStore } from './storage.ts'
import type { FetchLike } from './driveStore.ts'

/** The apps' own folder in the signed-in person's OneDrive; a file's name follows, then `:/content` to upload. */
export const GRAPH_APP_FOLDER = 'https://graph.microsoft.com/v1.0/me/drive/special/approot:/'

export function oneDriveStore(fetchFn: FetchLike, getToken: () => Promise<string>): TextStore {
  const fail = (status: number) => new Error('OneDrive error ' + String(status))
  return {
    kind: 'onedrive',
    label: 'OneDrive',
    async read(name) {
      const token = await getToken()
      const item = await fetchFn(GRAPH_APP_FOLDER + encodeURIComponent(name), { method: 'GET', headers: { Authorization: 'Bearer ' + token } })
      if (item.status === 404) return null
      if (!item.ok) throw fail(item.status)
      const body = (await item.json()) as Record<string, unknown> | null
      const link = body?.['@microsoft.graph.downloadUrl']
      if (typeof link !== 'string') throw new Error('OneDrive gave no download link')
      // The link is already signed; a browser will not follow OneDrive's redirect with the header.
      const file = await fetchFn(link)
      if (!file.ok) throw fail(file.status)
      return file.text()
    },
    async write(name, text) {
      const token = await getToken()
      const put = await fetchFn(GRAPH_APP_FOLDER + encodeURIComponent(name) + ':/content', {
        method: 'PUT',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: text,
      })
      if (!put.ok) throw fail(put.status)
    },
  }
}
```
