# storage.ts

**File:** `src/shared/storage.ts`
**Tests:** `tests/storage.test.ts`
**Depends on:** none

## Purpose
One small interface for "where an app keeps its data", so every app saves and loads the same way
whether the data is in this browser, a folder the user picked, their Google Drive or their OneDrive.
This file defines the interface and the browser version.

## Interface
```ts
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

export function browserStore(kv: KeyValue, prefix?: string): TextStore
```

## Rules
- **kinds**: `StoreKind` is exactly `'browser' | 'folder' | 'drive' | 'onedrive'`; `'onedrive'` is the store in `src/shared/oneDriveStore.ts`.
- **browser-kind**: `browserStore(kv)` has `kind` `'browser'` and `label` `'This browser'`.
- **browser-prefix**: file `name` is stored under the key `prefix + name`; the default prefix is `'apps:'`. Example: writing `planner.json` sets the key `'apps:planner.json'`.
- **browser-read**: `read(name)` resolves to the stored text, or `null` when the key is not set.
- **browser-write**: `write(name, text)` stores `text` under the key and resolves.

## Out of scope
Folders, Google Drive and OneDrive (other files), quotas, events from other tabs.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
export type StoreKind = 'browser' | 'folder' | 'drive'
=======
export type StoreKind = 'browser' | 'folder' | 'drive' | 'onedrive'
>>>>>>> REPLACE
```
