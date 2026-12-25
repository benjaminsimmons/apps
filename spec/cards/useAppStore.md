# useAppStore.ts

**File:** `src/useAppStore.ts`
**Tests:** `tests/useAppStore.test.ts`
**Depends on:** `src/shared/edition.ts`, `src/shared/storage.ts`, `src/shared/folderStore.ts`, `src/shared/savedFolder.ts`, `src/shared/driveStore.ts`, `src/shared/driveSignIn.ts`, `src/shared/sharing.ts`, `src/shared/picker.ts`, `src/menu/persist.ts`, `src/appConfig.ts`, `src/shared/attachments.ts`, `src/shared/folderAttachments.ts`

## Purpose
Where the apps save (this browser, a folder or Google Drive), changing it, and sharing the Menu planner.

## Interface
```ts
export interface AppStoreApi {
  /** Where the apps save: this browser, a folder or Google Drive. */
  store: TextStore
  /** Sharing the Menu planner; null unless the store is Drive. */
  menuSharing: SharingApi | null
  /** True when Drive is the choice and its sign-in has run out. */
  reconnect: boolean
  /** True when the chosen folder has to be opened again. */
  folderAsk: boolean
  /** A line to show once, or `''`. */
  notice: string
  clearNotice: () => void
  onUseBrowser: () => void
  onUseFolder: () => void
  onOpenFolder: () => void
  onUseDrive: () => void
}

export function useAppStore(signInFailed: boolean): AppStoreApi
```

## Rules
- **store**: the store starts as `driveFor()` when `window.localStorage.getItem(EDITION.prefix + STORAGE_ITEM)` is `'drive'`, otherwise as `browserStore(window.localStorage, EDITION.prefix)`. `onUseBrowser` and `onUseFolder` (once a folder is picked) remove that item and clear the reconnect notice. `onUseBrowser` sets a new `browserStore(window.localStorage, EDITION.prefix)`. `onUseFolder` calls `showDirectoryPicker({ mode: 'readwrite' })` on `window` (typed as `window as unknown as { showDirectoryPicker(options: { mode: 'readwrite' }): Promise<FolderHandleLike> }`) and, when it resolves, sets `folderStore(handle)`; a cancelled pick changes nothing. `canUseFolder` is `canPickFolder(window)`.
- **drive**: `onUseDrive` clears the notice and calls `nav.to(signInUrl(GOOGLE_CLIENT_ID, window.location.origin + window.location.pathname, SIGN_IN_SCOPE, state))`, where `SIGN_IN_SCOPE` (exported) is `DRIVE_SCOPE + ' ' + APPDATA_SCOPE`, where `state` is `window.location.hash`, or `'#/'` when that is `''`. The whole page goes to Google; no pop-up is used.
- **sign-in-failed**: after a `'failed'` reply the notice starts as `DRIVE_SIGN_IN_FAILED`, and the storage choice is unchanged.
- **drive-store**: `driveFor()` is `clearNameStore(namedStore(driveStore(fetchFn, driveToken), DRIVE_PREFIX), sharingDrive(fetchFn, driveToken), DRIVE_PREFIX)`, where `DRIVE_PREFIX` is `'test-'` in the test version and `''` otherwise, so the test version keeps its own files in Drive apart from the main version's, and each app's file has a clear name such as `test-a@b.com-trip-planner.json` (see `src/shared/sharing.ts`).
- **menu-sharing**: while the store is Drive, `MenuApp` gets `sharing={menuSharing}`, a `sharingApi` for `menu.json` (app `menu`, name `Menu planner`), made with `useMemo` on the store only. Its `pick` loads Google's picker with `loadPicker(browserPickerPage(window))` and calls `pickFile` with the saved token and the build's `VITE_PICKER_KEY`; its `saveOwn` saves the loaded meals once with `saveData(store, await loadData(store))`. Otherwise `sharing` is null (#282 (Apps: share an app with another person through Google Drive, merged automatically)).
- **drive-first-move**: the Drive store's `read(name)` falls back to this browser's copy when Drive has no such file: when the Drive read gives `null`, it reads `browserStore(window.localStorage, EDITION.prefix).read(name)`, and if that is not `null` it writes that text to Drive under the same name before returning it. So the first sign-in copies what was kept in this browser into Drive. When Drive has the file, Drive's copy is used and the browser copy is left alone. `getToken` gives `savedToken(window.localStorage, EDITION.prefix, Date.now())` when it is not `''`; otherwise it shows the reconnect notice and rejects with `new Error(DRIVE_RECONNECT)`.
- **folder-kept**: the folder choice survives a reload (#291 (Apps: the chosen folder is forgotten when the page reloads)). `FOLDER_DB` (in `appConfig.ts`) is `EDITION.prefix + 'folder'`.
  When a folder is picked, `onUseFolder` saves the handle with `saveFolder(window.indexedDB, FOLDER_DB, handle as SavedFolderHandle)` (a failure is ignored) and sets `EDITION.prefix + STORAGE_ITEM` to `'folder'`.
  When that item is `'folder'` at the start and `canPickFolder(window)` is true, the store starts as `savedFolderStore(window.indexedDB, FOLDER_DB, () => setFolderAsk(true))`.
  While `folderAsk` is true the page shows, straight after the reconnect notice, `<div role="alert" className="notice">` with `<p>` reading `FOLDER_REOPEN` and `<button type="button">Open the folder</button>`:
  it calls `reopenFolder(window.indexedDB, FOLDER_DB)`; a store sets `folderAsk` false and becomes the store; null calls `onUseFolder()` so the person can choose it again. `onUseBrowser` and a picked folder set `folderAsk` false.
- **attachments**: `attachments` is made with `useMemo` on the store only: for Drive, `driveAttachments(window.fetch, driveToken, 'Planner', DRIVE_PREFIX)`; for a folder, `folderAttachments` with the saved folder from `loadFolder(window.indexedDB, FOLDER_DB)` (when it is missing or not granted, `setFolderAsk(true)` and null), prefix `'test-'` in the test version, and `URL.createObjectURL` for links; null for this browser.

## Out of scope
The notices themselves, which are in `AppNotices.tsx`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { loadData, saveData } from './menu/persist.ts'
import { DRIVE_PREFIX, DRIVE_RECONNECT, DRIVE_SIGN_IN_FAILED, fetchFn, FOLDER_DB, GOOGLE_CLIENT_ID, nav, PICKER_KEY, SIGN_IN_SCOPE } from './appConfig.ts'
=======
import { loadData, saveData } from './menu/persist.ts'
import type { AttachmentStore } from './shared/attachments.ts'
import { driveAttachments, type UploadFetch } from './shared/attachments.ts'
import { folderAttachments, type AttachDirHandle } from './shared/folderAttachments.ts'
import { loadFolder } from './shared/savedFolder.ts'
import { DRIVE_PREFIX, DRIVE_RECONNECT, DRIVE_SIGN_IN_FAILED, fetchFn, FOLDER_DB, GOOGLE_CLIENT_ID, nav, PICKER_KEY, SIGN_IN_SCOPE } from './appConfig.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
  menuSharing: SharingApi | null
  /** True when Drive is the choice and its sign-in has run out. */
=======
  menuSharing: SharingApi | null
  /** Where attached files go: Drive or the chosen folder; null when data is saved only in this browser. */
  attachments: AttachmentStore | null
  /** True when Drive is the choice and its sign-in has run out. */
>>>>>>> REPLACE
<<<<<<< SEARCH
  }, [store])
  const [notice, setNotice] = useState(signInFailed ? DRIVE_SIGN_IN_FAILED : '')
=======
  }, [store])
  // Attachments follow the store: a folder in Drive, or in the chosen folder. Made again only when the store changes.
  const attachments = useMemo<AttachmentStore | null>(() => {
    if (store.kind === 'drive') return driveAttachments(((url, init) => window.fetch(url, init)) as UploadFetch, driveToken, 'Planner', DRIVE_PREFIX)
    if (store.kind !== 'folder') return null
    const chosen = async (): Promise<AttachDirHandle | null> => {
      const handle = await loadFolder(window.indexedDB, FOLDER_DB)
      if (handle === null || (await handle.queryPermission({ mode: 'readwrite' })) !== 'granted') { setFolderAsk(true); return null }
      return handle as unknown as AttachDirHandle
    }
    return folderAttachments(chosen, 'Planner', EDITION.test ? 'test-' : '', (file) => URL.createObjectURL(file))
    // driveToken only reads the saved sign-in, so the store alone decides when this is made again.
  }, [store])
  const [notice, setNotice] = useState(signInFailed ? DRIVE_SIGN_IN_FAILED : '')
>>>>>>> REPLACE
<<<<<<< SEARCH
  return { store, menuSharing, reconnect, folderAsk, notice, clearNotice: () => setNotice(''), onUseBrowser, onUseFolder, onOpenFolder, onUseDrive }
=======
  return { store, menuSharing, attachments, reconnect, folderAsk, notice, clearNotice: () => setNotice(''), onUseBrowser, onUseFolder, onOpenFolder, onUseDrive }
>>>>>>> REPLACE
```
