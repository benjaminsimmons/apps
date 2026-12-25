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
import type { AttachmentStore } from './shared/attachments.ts'
import { driveAttachments, type UploadFetch } from './shared/attachments.ts'
import { folderAttachments, type AttachDirHandle } from './shared/folderAttachments.ts'
import { loadFolder } from './shared/savedFolder.ts'
import { DRIVE_PREFIX, DRIVE_RECONNECT, DRIVE_SIGN_IN_FAILED, fetchFn, FOLDER_DB, GOOGLE_CLIENT_ID, nav, PICKER_KEY, SIGN_IN_SCOPE } from './appConfig.ts'

export interface AppStoreApi {
  /** Where the apps save: this browser, a folder or Google Drive. */
  store: TextStore
  /** Sharing the Menu planner; null unless the store is Drive. */
  menuSharing: SharingApi | null
  /** Where attached files go: Drive or the chosen folder; null when data is saved only in this browser. */
  attachments: AttachmentStore | null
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
  return { store, menuSharing, attachments, reconnect, folderAsk, notice, clearNotice: () => setNotice(''), onUseBrowser, onUseFolder, onOpenFolder, onUseDrive }
}
