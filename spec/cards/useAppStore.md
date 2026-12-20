# useAppStore.ts

**File:** `src/useAppStore.ts`
**Tests:** `tests/useAppStore.test.ts`
**Depends on:** `src/shared/edition.ts`, `src/shared/storage.ts`, `src/shared/folderStore.ts`, `src/shared/savedFolder.ts`, `src/shared/driveStore.ts`, `src/shared/driveSignIn.ts`, `src/shared/sharing.ts`, `src/shared/picker.ts`, `src/menu/persist.ts`, `src/appConfig.ts`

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
- **folder-kept**: the folder choice survives a reload (#291 (Apps: the chosen folder is forgotten when the page reloads)). `FOLDER_DB` (module level, not exported) is `EDITION.prefix + 'folder'`.
  When a folder is picked, `onUseFolder` saves the handle with `saveFolder(window.indexedDB, FOLDER_DB, handle as SavedFolderHandle)` (a failure is ignored) and sets `EDITION.prefix + STORAGE_ITEM` to `'folder'`.
  When that item is `'folder'` at the start and `canPickFolder(window)` is true, the store starts as `savedFolderStore(window.indexedDB, FOLDER_DB, () => setFolderAsk(true))`.
  While `folderAsk` is true the page shows, straight after the reconnect notice, `<div role="alert" className="notice">` with `<p>` reading `FOLDER_REOPEN` and `<button type="button">Open the folder</button>`:
  it calls `reopenFolder(window.indexedDB, FOLDER_DB)`; a store sets `folderAsk` false and becomes the store; null calls `onUseFolder()` so the person can choose it again. `onUseBrowser` and a picked folder set `folderAsk` false.

## Out of scope
The notices themselves, which are in `AppNotices.tsx`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { useMemo, useState } from 'react'
import { EDITION } from './shared/edition.ts'
import { browserStore, type TextStore } from './shared/storage.ts'
import { folderStore, canPickFolder } from './shared/folderStore.ts'
import { reopenFolder, saveFolder, savedFolderStore, type SavedFolderHandle } from './shared/savedFolder.ts'
import { driveStore } from './shared/driveStore.ts'
import { namedStore, savedToken, signInUrl, STORAGE_ITEM } from './shared/driveSignIn.ts'
import { clearNameStore, sharingApi, sharingDrive, type SharingApi } from './shared/sharing.ts'
import { browserPickerPage, loadPicker, pickFile } from './shared/picker.ts'
import { loadData, saveData } from './menu/persist.ts'
import { DRIVE_PREFIX, DRIVE_RECONNECT, DRIVE_SIGN_IN_FAILED, fetchFn, FOLDER_DB, GOOGLE_CLIENT_ID, nav, PICKER_KEY, SIGN_IN_SCOPE } from './appConfig.ts'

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

/** Where the apps save, and changing it. `signInFailed` is true when Google has just sent back a failed sign-in. */
export function useAppStore(signInFailed: boolean): AppStoreApi {
  const driveChosen = () => window.localStorage.getItem(EDITION.prefix + STORAGE_ITEM) === 'drive'
  const [reconnect, setReconnect] = useState(() => driveChosen() && savedToken(window.localStorage, EDITION.prefix, Date.now()) === '')
  const driveToken = (): Promise<string> => {
    const token = savedToken(window.localStorage, EDITION.prefix, Date.now())
    if (token !== '') return Promise.resolve(token)
    setReconnect(true)
    return Promise.reject(new Error(DRIVE_RECONNECT))
  }
  const driveFor = (): TextStore => {
    const drive = clearNameStore(namedStore(driveStore(fetchFn, driveToken), DRIVE_PREFIX), sharingDrive(fetchFn, driveToken), DRIVE_PREFIX)
    const local = browserStore(window.localStorage, EDITION.prefix)
    return {
      ...drive,
      async read(name) {
        const text = await drive.read(name)
        if (text !== null) return text
        const kept = await local.read(name)
        if (kept !== null) await drive.write(name, kept)
        return kept
      },
    }
  }
  const [folderAsk, setFolderAsk] = useState(false)
  const folderChosen = () => window.localStorage.getItem(EDITION.prefix + STORAGE_ITEM) === 'folder' && canPickFolder(window)
  const [store, setStore] = useState<TextStore>(() => (driveChosen() ? driveFor() : folderChosen() ? savedFolderStore(window.indexedDB, FOLDER_DB, () => setFolderAsk(true)) : browserStore(window.localStorage, EDITION.prefix)))
  // Sharing the Menu planner through Drive (#282); null unless the meals are saved in Drive. Made again only when the store changes.
  const menuSharing = useMemo<SharingApi | null>(() => {
    if (store.kind !== 'drive') return null
    return sharingApi({
      drive: sharingDrive(fetchFn, driveToken),
      store: namedStore(driveStore(fetchFn, driveToken), DRIVE_PREFIX),
      file: 'menu.json',
      prefix: DRIVE_PREFIX,
      app: 'menu',
      appName: 'Menu planner',
      base: window.location.origin + window.location.pathname,
      pick: async (fileId, email) => pickFile(await loadPicker(browserPickerPage(window)), { fileId, email, token: await driveToken(), apiKey: typeof PICKER_KEY === 'string' ? PICKER_KEY : '' }),
      saveOwn: async () => { await saveData(store, await loadData(store)) },
    })
    // driveToken only reads the saved sign-in, so the store alone decides when this is made again.
  }, [store])
  const [notice, setNotice] = useState(signInFailed ? DRIVE_SIGN_IN_FAILED : '')
  const leaveDrive = () => { window.localStorage.removeItem(EDITION.prefix + STORAGE_ITEM); setReconnect(false) }

  const onUseBrowser = () => { setNotice(''); leaveDrive(); setFolderAsk(false); setStore(browserStore(window.localStorage, EDITION.prefix)) }
  // onUseFolder: copy it exactly, with the picker typed as returning Promise<SavedFolderHandle>, so `handle` is typed.
  const onUseFolder = () => {
    ;(window as unknown as { showDirectoryPicker(options: { mode: 'readwrite' }): Promise<SavedFolderHandle> }).showDirectoryPicker({ mode: 'readwrite' }).then(
      (handle) => {
        setNotice(''); leaveDrive(); setFolderAsk(false)
        window.localStorage.setItem(EDITION.prefix + STORAGE_ITEM, 'folder')
        saveFolder(window.indexedDB, FOLDER_DB, handle as SavedFolderHandle).catch(() => undefined)
        setStore(folderStore(handle))
      },
      () => undefined,
    )
  }
  const onOpenFolder = () => {
    reopenFolder(window.indexedDB, FOLDER_DB).then((reopened) => {
      if (reopened === null) { onUseFolder(); return }
      setFolderAsk(false)
      setStore(reopened)
    }, () => onUseFolder())
  }
  const onUseDrive = () => {
    setNotice('')
    const state = window.location.hash === '' ? '#/' : window.location.hash
    nav.to(signInUrl(GOOGLE_CLIENT_ID, window.location.origin + window.location.pathname, SIGN_IN_SCOPE, state))
  }
  return { store, menuSharing, reconnect, folderAsk, notice, clearNotice: () => setNotice(''), onUseBrowser, onUseFolder, onOpenFolder, onUseDrive }
}
```
