/** A file as this device last had it. */
export interface KeptCopy {
  text: string
  /** Goes up by one each time the copy changes, so two open pages can tell when the other has changed it. */
  rev: number
  /** True while it holds changes the chosen place (Google Drive, OneDrive or a folder) has not had yet. */
  waiting: boolean
  /** On the entry named as the file itself, when the place has accounts: the one last used, whose copy has its own name. */
  owner?: string
  /** True while it holds only changes made before anything was read from the chosen place. */
  early?: true
}

/** This device's own copy of each file, so the apps open and save with no internet. */
export interface DeviceCopy {
  read(name: string): Promise<KeptCopy | null>
  /** Replaces the copy with what `make` gives for the one kept now, with nothing able to change it in between; null leaves it. Gives the copy as it then is. */
  update(name: string, make: (kept: KeptCopy | null) => KeptCopy | null): Promise<KeptCopy | null>
}

/** Longer than this, the browser's database is taken as not answering, so the app goes on without it. */
export const DEVICE_WAIT_MS = 5000
const STORE = 'files'
const NO_ANSWER = 'This device\'s storage did not answer.'

/** The device's copies, in the browser's own database `dbName`. */
export function deviceCopy(idb: IDBFactory, dbName: string, waitMs = DEVICE_WAIT_MS): DeviceCopy {
  // Once it has not answered, it is not asked again until the page reloads, so each change does not wait anew.
  let silent = false
  const act = <T>(mode: IDBTransactionMode, work: (files: IDBObjectStore, done: (value: T) => void) => void): Promise<T> =>
    new Promise<T>((resolve, reject) => {
      if (silent) { reject(new Error(NO_ANSWER)); return }
      const timer = setTimeout(() => { silent = true; reject(new Error(NO_ANSWER)) }, waitMs)
      const fail = (error: unknown) => { clearTimeout(timer); reject(error instanceof Error ? error : new Error('This device\'s storage failed.')) }
      const open = idb.open(dbName, 1)
      open.onupgradeneeded = () => { open.result.createObjectStore(STORE) }
      open.onerror = () => fail(open.error)
      open.onsuccess = () => {
        const db = open.result
        const tx = db.transaction(STORE, mode)
        let value: T
        let thrown: unknown
        tx.oncomplete = () => { db.close(); clearTimeout(timer); resolve(value) }
        tx.onabort = () => { db.close(); fail(thrown ?? tx.error) }
        try {
          work(tx.objectStore(STORE), (v) => { value = v })
        } catch (e) {
          thrown = e
          tx.abort()
        }
      }
    })
  return {
    read: (name) => act<KeptCopy | null>('readonly', (files, done) => {
      const get = files.get(name)
      get.onsuccess = () => done((get.result as KeptCopy | undefined) ?? null)
    }),
    update: (name, make) => act<KeptCopy | null>('readwrite', (files, done) => {
      const get = files.get(name)
      get.onsuccess = () => {
        const kept = (get.result as KeptCopy | undefined) ?? null
        const next = make(kept)
        if (next !== null) files.put(next, name)
        done(next ?? kept)
      }
    }),
  }
}
