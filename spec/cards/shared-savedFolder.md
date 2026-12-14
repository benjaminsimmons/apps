# shared savedFolder.ts

**File:** `src/shared/savedFolder.ts`
**Tests:** `tests/shared-savedFolder.test.ts`
**Depends on:** `src/shared/folderStore.ts`, `src/shared/storage.ts`

## Purpose
Remembers the folder a person chose for storage, so a page reload keeps using it
(#291 (Apps: the chosen folder is forgotten when the page reloads)). The folder handle is kept in IndexedDB;
on the next visit the browser may need the person's OK again, which only a button press can ask for.

## Interface
```ts
import type { FolderHandleLike } from './folderStore.ts'
import type { TextStore } from './storage.ts'

export const FOLDER_REOPEN = 'Your data is in a folder on this computer. The browser needs your OK to open it again.'

export interface SavedFolderHandle extends FolderHandleLike {
  queryPermission(options: { mode: 'readwrite' }): Promise<string>
  requestPermission(options: { mode: 'readwrite' }): Promise<string>
}

export function saveFolder(idb: IDBFactory, dbName: string, handle: SavedFolderHandle): Promise<void>
export function loadFolder(idb: IDBFactory, dbName: string): Promise<SavedFolderHandle | null>
export function savedFolderStore(idb: IDBFactory, dbName: string, onBlocked: () => void): TextStore
export function reopenFolder(idb: IDBFactory, dbName: string): Promise<TextStore | null>
```

## Rules
- **keep**: the handle is kept in database `dbName` (version 1), object store `'folder'`, under the key `'chosen'`.
  `saveFolder` puts it there, replacing any earlier one; `loadFolder` gives it back, or null when none is kept.
- **saved-store**: `savedFolderStore` loads the handle once, when it is made. Each `read` and `write` waits for it, then:
  when there is no handle, or `queryPermission({ mode: 'readwrite' })` is not `'granted'`, it calls `onBlocked()` and rejects with
  `new Error(FOLDER_REOPEN)`; otherwise it does the same as `folderStore(handle)`. Its `kind` is `'folder'` and its `label` is `'Folder on this computer'`.
- **reopen**: `reopenFolder` loads the handle; with none it gives null. Otherwise it calls `requestPermission({ mode: 'readwrite' })`
  and gives `folderStore(handle)` when that is `'granted'`, or null.

## Shape
```ts
const RW = { mode: 'readwrite' } as const

function inFolderDb<T>(idb: IDBFactory, dbName: string, mode: IDBTransactionMode, act: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = idb.open(dbName, 1)
    open.onupgradeneeded = () => { open.result.createObjectStore('folder') }
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      const req = act(db.transaction('folder', mode).objectStore('folder'))
      req.onsuccess = () => { db.close(); resolve(req.result as T) }
      req.onerror = () => { db.close(); reject(req.error) }
    }
  })
}

export async function saveFolder(idb, dbName, handle) { await inFolderDb(idb, dbName, 'readwrite', (s) => s.put(handle, 'chosen')) }
export async function loadFolder(idb, dbName) { return (await inFolderDb<SavedFolderHandle | undefined>(idb, dbName, 'readonly', (s) => s.get('chosen'))) ?? null }
```

## Out of scope
Where the notice shows and what its button does: that is `App.tsx`.
