import { useCallback, useMemo, useState } from 'react'
import { EDITION } from './shared/edition.ts'
import { browserStore, type TextStore } from './shared/storage.ts'
import { deviceCopy } from './shared/deviceCopy.ts'
import { movedCopies } from './shared/oldNames.ts'
import { folderStore, canPickFolder } from './shared/folderStore.ts'
import { loadFolder, reopenFolder, saveFolder, savedFolderStore, type SavedFolderHandle } from './shared/savedFolder.ts'
import { driveStore } from './shared/driveStore.ts'
import { namedStore, savedToken, signInUrl, SIGN_IN_ITEM, STORAGE_ITEM } from './shared/driveSignIn.ts'
import { ACCOUNT_ITEM, forgetRenewal } from './shared/driveRenewal.ts'
import { oneDriveStore } from './shared/oneDriveStore.ts'
import { markSignIn, oneDriveSignInUrl, ONEDRIVE_SIGN_IN_ITEM, type SignInService } from './shared/oneDriveSignIn.ts'
import { withFirstMove } from './shared/firstMove.ts'
import { tokenGetter } from './shared/tokenGetter.ts'
import { clearNameStore, sharingApi, sharingDrive, type SharingApi, type SharingDrive } from './shared/sharing.ts'
import { browserPickerPage, loadPicker, pickFile } from './shared/picker.ts'
import { loadData, saveData } from './menu/persist.ts'
import { driveAttachments, type AttachmentStore, type UploadFetch } from './shared/attachments.ts'
import { folderAttachments, type AttachDirHandle } from './shared/folderAttachments.ts'
import {
  DRIVE_PREFIX, DRIVE_RECONNECT, DRIVE_SIGN_IN_FAILED, fetchFn, FOLDER_DB, GOOGLE_CLIENT_ID, MICROSOFT_CLIENT_ID, nav,
  ONEDRIVE_RECONNECT, ONEDRIVE_SIGN_IN_FAILED, PICKER_KEY, SIGN_IN_SCOPE,
} from './appConfig.ts'
import { useDriveRenewal } from './useDriveRenewal.ts'

export interface AppStoreApi {
  /** Where the apps save: this browser, a folder, Google Drive or OneDrive. */
  store: TextStore
  /** Sharing the Menu planner; null unless the store is Drive. */
  menuSharing: SharingApi | null
  /** Where attached files go: Drive or the chosen folder; null otherwise. */
  attachments: AttachmentStore | null
  /** True when Drive is the choice and its sign-in has run out. */
  reconnect: boolean
  /** True while the page is leaving to renew the Drive sign-in by itself. */
  renewing: boolean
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

/** Where the apps save, and changing it. `signInFailed` is true when a sign-in has just come back failed; `failedService` says which. `justBack` is true when the page has just come back from any sign-in. */
export function useAppStore(signInFailed: boolean, failedService: SignInService = 'drive', justBack = signInFailed): AppStoreApi {
  const chosen = () => window.localStorage.getItem(EDITION.prefix + STORAGE_ITEM)
  const local = () => browserStore(window.localStorage, EDITION.prefix)
  const [reconnect, setReconnect] = useState(() => chosen() === 'drive' && savedToken(window.localStorage, EDITION.prefix, Date.now()) === '')
  const [oneDriveReconnect, setOneDriveReconnect] = useState(() => chosen() === 'onedrive' && savedToken(window.localStorage, EDITION.prefix, Date.now(), ONEDRIVE_SIGN_IN_ITEM) === '')
  // A place no longer chosen is still read once, to copy finished work from it, and never asks to be reconnected.
  const driveToken = tokenGetter(window.localStorage, EDITION.prefix, SIGN_IN_ITEM, Date.now, () => { if (chosen() === 'drive') setReconnect(true) }, DRIVE_RECONNECT)
  const oneDriveToken = tokenGetter(window.localStorage, EDITION.prefix, ONEDRIVE_SIGN_IN_ITEM, Date.now, () => { if (chosen() === 'onedrive') setOneDriveReconnect(true) }, ONEDRIVE_RECONNECT)
  const renewing = useDriveRenewal(justBack, useCallback(() => setReconnect(false), []))
  // Keeps the account's address, so Google knows which one to renew when the sign-in runs out.
  const driveCalls = (): SharingDrive => {
    const drive = sharingDrive(fetchFn, driveToken)
    const myEmail = async () => {
      const email = await drive.myEmail()
      if (email !== '') window.localStorage.setItem(EDITION.prefix + ACCOUNT_ITEM, email)
      return email
    }
    return { ...drive, myEmail }
  }
  // Every place but this browser also gets a copy on this device, so the apps work with no internet.
  const kept = (s: TextStore): TextStore => (window.indexedDB === undefined ? s : { ...s, device: movedCopies(deviceCopy(window.indexedDB, EDITION.prefix + 'device-' + s.kind)) })
  const driveFor = (): TextStore => withFirstMove(clearNameStore(namedStore(driveStore(fetchFn, driveToken), DRIVE_PREFIX), driveCalls(), DRIVE_PREFIX), local())
  const oneDriveFor = (): TextStore => withFirstMove(namedStore(oneDriveStore(fetchFn, oneDriveToken), DRIVE_PREFIX), local())
  const [folderAsk, setFolderAsk] = useState(false)
  const [store, setStore] = useState<TextStore>(() => {
    const c = chosen()
    if (c === 'drive') return kept(driveFor())
    if (c === 'onedrive') return kept(oneDriveFor())
    if (c === 'folder' && canPickFolder(window)) return kept(savedFolderStore(window.indexedDB, FOLDER_DB, () => setFolderAsk(true)))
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
  const leaveDrive = () => { window.localStorage.removeItem(EDITION.prefix + STORAGE_ITEM); forgetRenewal(window.localStorage, EDITION.prefix); setReconnect(false); setOneDriveReconnect(false) }
  const state = () => (window.location.hash === '' ? '#/' : window.location.hash)
  const here = () => window.location.origin + window.location.pathname

  const onUseBrowser = () => { setNotice(''); leaveDrive(); setFolderAsk(false); setStore(local()) }
  const onUseFolder = () => {
    ;(window as unknown as { showDirectoryPicker(options: { mode: 'readwrite' }): Promise<SavedFolderHandle> }).showDirectoryPicker({ mode: 'readwrite' }).then(
      (handle) => {
        setNotice(''); leaveDrive(); setFolderAsk(false)
        window.localStorage.setItem(EDITION.prefix + STORAGE_ITEM, 'folder')
        saveFolder(window.indexedDB, FOLDER_DB, handle).catch(() => undefined)
        setStore(kept(folderStore(handle)))
      },
      () => undefined,
    )
  }
  const onOpenFolder = () => {
    reopenFolder(window.indexedDB, FOLDER_DB).then((reopened) => {
      if (reopened === null) { onUseFolder(); return }
      setFolderAsk(false)
      setStore(kept(reopened))
    }, () => onUseFolder())
  }
  const onUseDrive = () => {
    setNotice('')
    forgetRenewal(window.localStorage, EDITION.prefix)
    markSignIn(window.localStorage, EDITION.prefix, 'drive')
    nav.to(signInUrl(GOOGLE_CLIENT_ID, here(), SIGN_IN_SCOPE, state()))
  }
  const onUseOneDrive = MICROSOFT_CLIENT_ID === '' ? null : () => {
    setNotice('')
    markSignIn(window.localStorage, EDITION.prefix, 'onedrive')
    nav.to(oneDriveSignInUrl(MICROSOFT_CLIENT_ID, here(), state()))
  }
  return {
    store, menuSharing, attachments, reconnect, renewing, oneDriveReconnect, folderAsk, notice, clearNotice: () => setNotice(''),
    onUseBrowser, onUseFolder, onOpenFolder, onUseDrive, onUseOneDrive,
  }
}
