/** A small stand-in for the browser's IndexedDB: enough for one object store read and written by key. */
type Req = { result?: unknown; error: unknown; onsuccess?: () => void; onerror?: () => void; onupgradeneeded?: () => void }

export function fakeIdb(): IDBFactory {
  const dbs = new Map<string, Map<string, Map<IDBValidKey, unknown>>>()
  const later = (req: Req, value: unknown) => { setTimeout(() => { req.result = value; req.onsuccess?.() }, 0); return req }
  return {
    open(name: string) {
      const req: Req = { error: null }
      setTimeout(() => {
        let stores = dbs.get(name)
        const db = {
          createObjectStore(store: string) { stores?.set(store, new Map()) },
          close() {},
          transaction(store: string) {
            const data = stores?.get(store)
            if (data === undefined) throw new Error('no store ' + store)
            const tx: { error: unknown; oncomplete?: () => void; onabort?: () => void; abort(): void; objectStore(): unknown } = {
              error: null,
              abort() { setTimeout(() => tx.onabort?.(), 0) },
              objectStore: () => ({
              get: (key: IDBValidKey) => later({ error: null }, data.get(key)),
              put: (value: unknown, key: IDBValidKey) => { data.set(key, value); return later({ error: null }, key) },
              delete: (key: IDBValidKey) => { data.delete(key); return later({ error: null }, undefined) },
            }) }
            // Like the real one, it completes once its requests, and those they led to, have been answered.
            setTimeout(() => setTimeout(() => setTimeout(() => tx.oncomplete?.(), 0), 0), 0)
            return tx
          },
        }
        req.result = db
        if (stores === undefined) { stores = new Map(); dbs.set(name, stores); req.onupgradeneeded?.() }
        req.onsuccess?.()
      }, 0)
      return req
    },
  } as unknown as IDBFactory
}

/** A folder handle whose files live in a map, with a permission state tests can set. */
export function fakeFolder(name: string, files: Record<string, string>, permission = 'granted') {
  const handle = {
    name,
    permission,
    asked: 0,
    queryPermission: async () => handle.permission,
    requestPermission: async () => { handle.asked += 1; return handle.permission },
    async getFileHandle(file: string, options?: { create?: boolean }) {
      if (!(file in files) && options?.create !== true) throw Object.assign(new Error('missing'), { name: 'NotFoundError' })
      return {
        getFile: async () => ({ text: async () => files[file] }),
        createWritable: async () => { let text = ''; return { write: async (d: string) => { text += d }, close: async () => { files[file] = text } } },
      }
    },
  }
  return handle
}
