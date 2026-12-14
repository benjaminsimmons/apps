import type { FolderHandleLike } from './folderStore.ts'
import type { TextStore } from './storage.ts'
import { folderStore } from './folderStore.ts'

export const FOLDER_REOPEN = 'Your data is in a folder on this computer. The browser needs your OK to open it again.'

export interface SavedFolderHandle extends FolderHandleLike {
  queryPermission(options: { mode: 'readwrite' }): Promise<string>
  requestPermission(options: { mode: 'readwrite' }): Promise<string>
}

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

export async function saveFolder(idb: IDBFactory, dbName: string, handle: SavedFolderHandle): Promise<void> {
  await inFolderDb(idb, dbName, 'readwrite', (s) => s.put(handle, 'chosen'))
}

export async function loadFolder(idb: IDBFactory, dbName: string): Promise<SavedFolderHandle | null> {
  const result = await inFolderDb<SavedFolderHandle | undefined>(idb, dbName, 'readonly', (s) => s.get('chosen'))
  return result ?? null
}

export function savedFolderStore(idb: IDBFactory, dbName: string, onBlocked: () => void): TextStore {
  let cachedHandle: SavedFolderHandle | null = null
  
  async function getHandle(): Promise<SavedFolderHandle | null> {
    if (cachedHandle !== null) {
      return cachedHandle
    }
    cachedHandle = await loadFolder(idb, dbName)
    return cachedHandle
  }
  
  return {
    kind: 'folder',
    label: 'Folder on this computer',
    async read(name) {
      const handle = await getHandle()
      if (handle === null) {
        onBlocked()
        throw new Error(FOLDER_REOPEN)
      }
      const permission = await handle.queryPermission(RW)
      if (permission !== 'granted') {
        onBlocked()
        throw new Error(FOLDER_REOPEN)
      }
      return folderStore(handle).read(name)
    },
    async write(name, text) {
      const handle = await getHandle()
      if (handle === null) {
        onBlocked()
        throw new Error(FOLDER_REOPEN)
      }
      const permission = await handle.queryPermission(RW)
      if (permission !== 'granted') {
        onBlocked()
        throw new Error(FOLDER_REOPEN)
      }
      return folderStore(handle).write(name, text)
    }
  }
}

export async function reopenFolder(idb: IDBFactory, dbName: string): Promise<TextStore | null> {
  const handle = await loadFolder(idb, dbName)
  if (handle === null) {
    return null
  }
  const permission = await handle.requestPermission(RW)
  if (permission !== 'granted') {
    return null
  }
  return folderStore(handle)
}
