export type StoreKind = 'browser' | 'folder' | 'drive' | 'onedrive'

/** Somewhere an app can read and write named text files. */
export interface TextStore {
  kind: StoreKind
  /** Shown to the user, for example `This browser`. */
  label: string
  /** The file's text, or null when there is no such file yet. */
  read(name: string): Promise<string | null>
  write(name: string, text: string): Promise<void>
}

/** The part of `window.localStorage` this file uses. */
export interface KeyValue {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

export function browserStore(kv: KeyValue, prefix = 'apps:'): TextStore {
  return {
    kind: 'browser',
    label: 'This browser',
    read(name) {
      const key = prefix + name
      return Promise.resolve(kv.getItem(key))
    },
    write(name, text) {
      const key = prefix + name
      kv.setItem(key, text)
      return Promise.resolve()
    }
  }
}
