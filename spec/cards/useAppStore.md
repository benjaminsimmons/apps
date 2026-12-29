# useAppStore.ts

**File:** `src/useAppStore.ts`
**Tests:** `tests/useAppStore.test.ts`, `tests/useAppStore-oneDrive.test.ts`, `tests/useAppStore-noOneDrive.test.ts`
**Depends on:** `src/shared/edition.ts`, `src/shared/storage.ts`, `src/shared/folderStore.ts`, `src/shared/savedFolder.ts`, `src/shared/driveStore.ts`, `src/shared/driveSignIn.ts`, `src/shared/oneDriveStore.ts`, `src/shared/oneDriveSignIn.ts`, `src/shared/firstMove.ts`, `src/shared/tokenGetter.ts`, `src/shared/sharing.ts`, `src/shared/picker.ts`, `src/menu/persist.ts`, `src/appConfig.ts`, `src/shared/attachments.ts`, `src/shared/folderAttachments.ts`

## Purpose
Where the apps save (this browser, a folder, Google Drive or OneDrive), changing it, and sharing the Menu planner.

## Interface
```ts
import type { TextStore } from './shared/storage.ts'
import type { SharingApi } from './shared/sharing.ts'
import type { AttachmentStore } from './shared/attachments.ts'
import type { SignInService } from './shared/oneDriveSignIn.ts'

export interface AppStoreApi {
  /** Where the apps save: this browser, a folder, Google Drive or OneDrive. */
  store: TextStore
  /** Sharing the Menu planner; null unless the store is Drive. */
  menuSharing: SharingApi | null
  /** Where attached files go: Drive or the chosen folder; null otherwise. */
  attachments: AttachmentStore | null
  /** True when Drive is the choice and its sign-in has run out. */
  reconnect: boolean
  /** True when OneDrive is the choice and its sign-in has run out. */
  oneDriveReconnect: boolean
  /** True when the chosen folder has to be opened again. */
  folderAsk: boolean
  /** A line to show once, or `''`. */
  notice: string
  clearNotice: () => void
  onUseBrowser: () => void
  onUseFolder: () => void
  onOpenFolder: () => void
  onUseDrive: () => void
  /** Null until the Microsoft app is registered (`MICROSOFT_CLIENT_ID` is `''`); Use OneDrive is then hidden. */
  onUseOneDrive: (() => void) | null
}

/** `signInFailed` is true when a sign-in has just come back failed; `failedService` says which. */
export function useAppStore(signInFailed: boolean, failedService?: SignInService): AppStoreApi
```

## Rules
- **store**: `chosen` is `window.localStorage.getItem(EDITION.prefix + STORAGE_ITEM)`. The store starts as `driveFor()` when it is `'drive'`, `oneDriveFor()` when it is `'onedrive'`, the saved folder (rule folder-kept) when it is `'folder'` and `canPickFolder(window)` is true, and otherwise `browserStore(window.localStorage, EDITION.prefix)`.
- **leave**: `onUseBrowser` and `onUseFolder` (once a folder is picked) remove the `EDITION.prefix + STORAGE_ITEM` item and set both `reconnect` and `oneDriveReconnect` false. `onUseBrowser` also clears the notice and `folderAsk`, and sets a new `browserStore(window.localStorage, EDITION.prefix)`.
- **folder**: `onUseFolder` calls `showDirectoryPicker({ mode: 'readwrite' })` on `window` (typed as `window as unknown as { showDirectoryPicker(options: { mode: 'readwrite' }): Promise<SavedFolderHandle> }`) and, when it resolves, clears the notice and sets `folderStore(handle)`; a cancelled pick changes nothing.
- **tokens**: `driveToken` is `tokenGetter(window.localStorage, EDITION.prefix, SIGN_IN_ITEM, Date.now, () => setReconnect(true), DRIVE_RECONNECT)` and `oneDriveToken` is `tokenGetter(window.localStorage, EDITION.prefix, ONEDRIVE_SIGN_IN_ITEM, Date.now, () => setOneDriveReconnect(true), ONEDRIVE_RECONNECT)`. `reconnect` starts true when `chosen` is `'drive'` and `savedToken(window.localStorage, EDITION.prefix, Date.now())` is `''`; `oneDriveReconnect` starts true when `chosen` is `'onedrive'` and `savedToken(window.localStorage, EDITION.prefix, Date.now(), ONEDRIVE_SIGN_IN_ITEM)` is `''`.
- **drive-store**: `driveFor()` is `withFirstMove(clearNameStore(namedStore(driveStore(fetchFn, driveToken), DRIVE_PREFIX), sharingDrive(fetchFn, driveToken), DRIVE_PREFIX), browserStore(window.localStorage, EDITION.prefix))`. `DRIVE_PREFIX` is `'test-'` in the test version and `''` otherwise, so the test version keeps its own files apart, and each app's file has a clear name such as `test-a@b.com-trip-planner.json` (see `src/shared/sharing.ts`). `withFirstMove` copies this browser's file the first time Drive has none.
- **onedrive-store**: `oneDriveFor()` is `withFirstMove(namedStore(oneDriveStore(fetchFn, oneDriveToken), DRIVE_PREFIX), browserStore(window.localStorage, EDITION.prefix))`, so the files are `planner.json`, `trip.json`, `menu.json` and `exercise.json` in the apps' OneDrive folder (`test-planner.json` and so on in the test version), and the first sign-in copies what this browser kept.
- **drive**: `onUseDrive` clears the notice, calls `markSignIn(window.localStorage, EDITION.prefix, 'drive')`, then `nav.to(signInUrl(GOOGLE_CLIENT_ID, window.location.origin + window.location.pathname, SIGN_IN_SCOPE, state))`, where `state` is `window.location.hash`, or `'#/'` when that is `''`. The whole page goes to Google; no pop-up is used.
- **onedrive**: `onUseOneDrive` is null when `MICROSOFT_CLIENT_ID` is `''`. Otherwise it clears the notice, calls `markSignIn(window.localStorage, EDITION.prefix, 'onedrive')`, then `nav.to(oneDriveSignInUrl(MICROSOFT_CLIENT_ID, window.location.origin + window.location.pathname, state))`, with `state` as in rule drive.
- **sign-in-failed**: when `signInFailed` is true the notice starts as `ONEDRIVE_SIGN_IN_FAILED` when `failedService` is `'onedrive'`, and as `DRIVE_SIGN_IN_FAILED` otherwise (`failedService` defaults to `'drive'`). The storage choice is unchanged.
- **menu-sharing**: while the store's `kind` is `'drive'`, `menuSharing` is a `sharingApi` for `menu.json` (app `menu`, name `Menu planner`), made with `useMemo` on the store only, with `drive: sharingDrive(fetchFn, driveToken)`, `store: namedStore(driveStore(fetchFn, driveToken), DRIVE_PREFIX)`, `prefix: DRIVE_PREFIX` and `base: window.location.origin + window.location.pathname`. Its `pick` loads Google's picker with `loadPicker(browserPickerPage(window))` and calls `pickFile` with `{ fileId, email, token: await driveToken(), apiKey }`, where `apiKey` is `PICKER_KEY` when it is a string and `''` otherwise; its `saveOwn` saves the loaded meals once with `saveData(store, await loadData(store))`. For any other store it is null.
- **folder-kept**: the folder choice survives a reload. When a folder is picked, `onUseFolder` saves the handle with `saveFolder(window.indexedDB, FOLDER_DB, handle)` (a failure is ignored), sets `folderAsk` false and sets `EDITION.prefix + STORAGE_ITEM` to `'folder'`. The saved-folder store at the start is `savedFolderStore(window.indexedDB, FOLDER_DB, () => setFolderAsk(true))`. `onOpenFolder` calls `reopenFolder(window.indexedDB, FOLDER_DB)`: a store sets `folderAsk` false and becomes the store; null, or a failure, calls `onUseFolder()` so the person can choose it again.
- **attachments**: `attachments` is made with `useMemo` on the store only: for `'drive'`, `driveAttachments(((url, init) => window.fetch(url, init)) as UploadFetch, driveToken, 'Planner', DRIVE_PREFIX)`; for `'folder'`, `folderAttachments` with the saved folder from `loadFolder(window.indexedDB, FOLDER_DB)` (when it is missing or `queryPermission({ mode: 'readwrite' })` is not `'granted'`, `setFolderAsk(true)` and null), prefix `'test-'` in the test version and `''` otherwise, and `(file) => URL.createObjectURL(file)` for links; null for this browser and for OneDrive.
- **returns**: the hook returns `{ store, menuSharing, attachments, reconnect, oneDriveReconnect, folderAsk, notice, clearNotice: () => setNotice(''), onUseBrowser, onUseFolder, onOpenFolder, onUseDrive, onUseOneDrive }`.

## Shape
```ts
export function useAppStore(signInFailed: boolean, failedService: SignInService = 'drive'): AppStoreApi {
  const chosen = () => window.localStorage.getItem(EDITION.prefix + STORAGE_ITEM)
  const local = () => browserStore(window.localStorage, EDITION.prefix)
  const [reconnect, setReconnect] = useState(() => chosen() === 'drive' && savedToken(window.localStorage, EDITION.prefix, Date.now()) === '')
  const [oneDriveReconnect, setOneDriveReconnect] = useState(() => chosen() === 'onedrive' && savedToken(window.localStorage, EDITION.prefix, Date.now(), ONEDRIVE_SIGN_IN_ITEM) === '')
  const driveToken = tokenGetter(window.localStorage, EDITION.prefix, SIGN_IN_ITEM, Date.now, () => setReconnect(true), DRIVE_RECONNECT)
  const oneDriveToken = tokenGetter(window.localStorage, EDITION.prefix, ONEDRIVE_SIGN_IN_ITEM, Date.now, () => setOneDriveReconnect(true), ONEDRIVE_RECONNECT)
  const driveFor = (): TextStore => withFirstMove(clearNameStore(namedStore(driveStore(fetchFn, driveToken), DRIVE_PREFIX), sharingDrive(fetchFn, driveToken), DRIVE_PREFIX), local())
  const oneDriveFor = (): TextStore => withFirstMove(namedStore(oneDriveStore(fetchFn, oneDriveToken), DRIVE_PREFIX), local())
  const [folderAsk, setFolderAsk] = useState(false)
  const [store, setStore] = useState<TextStore>(() => {
    const c = chosen()
    if (c === 'drive') return driveFor()
    if (c === 'onedrive') return oneDriveFor()
    if (c === 'folder' && canPickFolder(window)) return savedFolderStore(window.indexedDB, FOLDER_DB, () => setFolderAsk(true))
    return local()
  })
  // menuSharing and attachments: useMemo on [store] only, as in rules menu-sharing and attachments.
  const [notice, setNotice] = useState(signInFailed ? (failedService === 'onedrive' ? ONEDRIVE_SIGN_IN_FAILED : DRIVE_SIGN_IN_FAILED) : '')
  const leaveDrive = () => { window.localStorage.removeItem(EDITION.prefix + STORAGE_ITEM); setReconnect(false); setOneDriveReconnect(false) }
  const state = () => (window.location.hash === '' ? '#/' : window.location.hash)
  const here = () => window.location.origin + window.location.pathname
  const onUseOneDrive = MICROSOFT_CLIENT_ID === '' ? null : () => {
    setNotice('')
    markSignIn(window.localStorage, EDITION.prefix, 'onedrive')
    nav.to(oneDriveSignInUrl(MICROSOFT_CLIENT_ID, here(), state()))
  }
  // onUseBrowser, onUseFolder, onOpenFolder and onUseDrive as in the rules.
}
```

## Out of scope
The notices themselves, which are in `AppNotices.tsx`; attachments in OneDrive.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { useMemo, useState } from 'react'
import { EDITION } from './shared/edition.ts'
import { browserStore, type TextStore } from './shared/storage.ts'
import { folderStore, canPickFolder } from './shared/folderStore.ts'
import { loadFolder, reopenFolder, saveFolder, savedFolderStore, type SavedFolderHandle } from './shared/savedFolder.ts'
import { driveStore } from './shared/driveStore.ts'
import { namedStore, savedToken, signInUrl, SIGN_IN_ITEM, STORAGE_ITEM } from './shared/driveSignIn.ts'
import { oneDriveStore } from './shared/oneDriveStore.ts'
import { markSignIn, oneDriveSignInUrl, ONEDRIVE_SIGN_IN_ITEM, type SignInService } from './shared/oneDriveSignIn.ts'
import { withFirstMove } from './shared/firstMove.ts'
import { tokenGetter } from './shared/tokenGetter.ts'
import { clearNameStore, sharingApi, sharingDrive, type SharingApi } from './shared/sharing.ts'
import { browserPickerPage, loadPicker, pickFile } from './shared/picker.ts'
import { loadData, saveData } from './menu/persist.ts'
import { driveAttachments, type AttachmentStore, type UploadFetch } from './shared/attachments.ts'
import { folderAttachments, type AttachDirHandle } from './shared/folderAttachments.ts'
import {
  DRIVE_PREFIX, DRIVE_RECONNECT, DRIVE_SIGN_IN_FAILED, fetchFn, FOLDER_DB, GOOGLE_CLIENT_ID, MICROSOFT_CLIENT_ID, nav,
  ONEDRIVE_RECONNECT, ONEDRIVE_SIGN_IN_FAILED, PICKER_KEY, SIGN_IN_SCOPE,
} from './appConfig.ts'

export interface AppStoreApi {
  /** Where the apps save: this browser, a folder, Google Drive or OneDrive. */
  store: TextStore
  /** Sharing the Menu planner; null unless the store is Drive. */
  menuSharing: SharingApi | null
  /** Where attached files go: Drive or the chosen folder; null otherwise. */
  attachments: AttachmentStore | null
  /** True when Drive is the choice and its sign-in has run out. */
  reconnect: boolean
  /** True when OneDrive is the choice and its sign-in has run out. */
  oneDriveReconnect: boolean
  /** True when the chosen folder has to be opened again. */
  folderAsk: boolean
  /** A line to show once, or `''`. */
  notice: string
  clearNotice: () => void
  onUseBrowser: () => void
  onUseFolder: () => void
  onOpenFolder: () => void
  onUseDrive: () => void
  /** Null until the Microsoft app is registered (`MICROSOFT_CLIENT_ID` is `''`); Use OneDrive is then hidden. */
  onUseOneDrive: (() => void) | null
}

/** Where the apps save, and changing it. `signInFailed` is true when a sign-in has just come back failed; `failedService` says which. */
export function useAppStore(signInFailed: boolean, failedService: SignInService = 'drive'): AppStoreApi {
  const chosen = () => window.localStorage.getItem(EDITION.prefix + STORAGE_ITEM)
  const local = () => browserStore(window.localStorage, EDITION.prefix)
  const [reconnect, setReconnect] = useState(() => chosen() === 'drive' && savedToken(window.localStorage, EDITION.prefix, Date.now()) === '')
  const [oneDriveReconnect, setOneDriveReconnect] = useState(() => chosen() === 'onedrive' && savedToken(window.localStorage, EDITION.prefix, Date.now(), ONEDRIVE_SIGN_IN_ITEM) === '')
  const driveToken = tokenGetter(window.localStorage, EDITION.prefix, SIGN_IN_ITEM, Date.now, () => setReconnect(true), DRIVE_RECONNECT)
  const oneDriveToken = tokenGetter(window.localStorage, EDITION.prefix, ONEDRIVE_SIGN_IN_ITEM, Date.now, () => setOneDriveReconnect(true), ONEDRIVE_RECONNECT)
  const driveFor = (): TextStore => withFirstMove(clearNameStore(namedStore(driveStore(fetchFn, driveToken), DRIVE_PREFIX), sharingDrive(fetchFn, driveToken), DRIVE_PREFIX), local())
  const oneDriveFor = (): TextStore => withFirstMove(namedStore(oneDriveStore(fetchFn, oneDriveToken), DRIVE_PREFIX), local())
  const [folderAsk, setFolderAsk] = useState(false)
  const [store, setStore] = useState<TextStore>(() => {
    const c = chosen()
    if (c === 'drive') return driveFor()
    if (c === 'onedrive') return oneDriveFor()
    if (c === 'folder' && canPickFolder(window)) return savedFolderStore(window.indexedDB, FOLDER_DB, () => setFolderAsk(true))
    return local()
  })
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
  // Attachments follow the store: a folder in Drive, or in the chosen folder; none in this browser or OneDrive. Made again only when the store changes.
  const attachments = useMemo<AttachmentStore | null>(() => {
    if (store.kind === 'drive') return driveAttachments(((url, init) => window.fetch(url, init)) as UploadFetch, driveToken, 'Planner', DRIVE_PREFIX)
    if (store.kind !== 'folder') return null
    const picked = async (): Promise<AttachDirHandle | null> => {
      const handle = await loadFolder(window.indexedDB, FOLDER_DB)
      if (handle === null || (await handle.queryPermission({ mode: 'readwrite' })) !== 'granted') { setFolderAsk(true); return null }
      return handle as unknown as AttachDirHandle
    }
    return folderAttachments(picked, 'Planner', EDITION.test ? 'test-' : '', (file) => URL.createObjectURL(file))
    // driveToken only reads the saved sign-in, so the store alone decides when this is made again.
  }, [store])
  const [notice, setNotice] = useState(signInFailed ? (failedService === 'onedrive' ? ONEDRIVE_SIGN_IN_FAILED : DRIVE_SIGN_IN_FAILED) : '')
  const leaveDrive = () => { window.localStorage.removeItem(EDITION.prefix + STORAGE_ITEM); setReconnect(false); setOneDriveReconnect(false) }
  const state = () => (window.location.hash === '' ? '#/' : window.location.hash)
  const here = () => window.location.origin + window.location.pathname

  const onUseBrowser = () => { setNotice(''); leaveDrive(); setFolderAsk(false); setStore(local()) }
  const onUseFolder = () => {
    ;(window as unknown as { showDirectoryPicker(options: { mode: 'readwrite' }): Promise<SavedFolderHandle> }).showDirectoryPicker({ mode: 'readwrite' }).then(
      (handle) => {
        setNotice(''); leaveDrive(); setFolderAsk(false)
        window.localStorage.setItem(EDITION.prefix + STORAGE_ITEM, 'folder')
        saveFolder(window.indexedDB, FOLDER_DB, handle).catch(() => undefined)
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
    markSignIn(window.localStorage, EDITION.prefix, 'drive')
    nav.to(signInUrl(GOOGLE_CLIENT_ID, here(), SIGN_IN_SCOPE, state()))
  }
  const onUseOneDrive = MICROSOFT_CLIENT_ID === '' ? null : () => {
    setNotice('')
    markSignIn(window.localStorage, EDITION.prefix, 'onedrive')
    nav.to(oneDriveSignInUrl(MICROSOFT_CLIENT_ID, here(), state()))
  }
  return {
    store, menuSharing, attachments, reconnect, oneDriveReconnect, folderAsk, notice, clearNotice: () => setNotice(''),
    onUseBrowser, onUseFolder, onOpenFolder, onUseDrive, onUseOneDrive,
  }
}
```
