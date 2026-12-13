# shared persist.ts

**File:** `src/shared/persist.ts`
**Tests:** `tests/shared-persist.test.ts`
**Depends on:** `src/shared/storage.ts`

## Purpose
Loads and saves one app's data file in whichever storage the user chose. Saving merges with what is already
there, so changes made on another device are not lost, and a file that cannot be read is never written over:
it is kept, unchanged, in a separate file before a restored backup replaces it. Every app's `persist.ts` describes
its file with a `DataFile` and calls these two functions, so this safety rule is written once.

## Interface
```ts
import type { TextStore } from './storage.ts'

/** How one app's data file is named, read, written and merged. */
export interface DataFile<T> {
  /** For example `menu.json`. */
  file: string
  /** Where an unreadable file is kept, unchanged, for example `menu.unreadable.json`. */
  unreadableFile: string
  /** The data when there is no file yet. */
  empty: () => T
  /** Reads the file's text; throws when it is not the app's data. */
  parse: (text: string) => T
  serialise: (data: T) => string
  /** Merges the data being saved with the data already in the file. */
  merge: (mine: T, stored: T) => T
  /** The error to reject with when the file cannot be read and may not be replaced. */
  blocked: () => Error
}

export function loadFile<T>(store: TextStore, spec: DataFile<T>): Promise<T>
export function saveFile<T>(store: TextStore, spec: DataFile<T>, data: T, replaceUnreadable?: boolean): Promise<T>
/** Merges the text of other people's shared copies of the file into `data`; a copy that cannot be read is skipped. */
export function mergeShared<T>(spec: DataFile<T>, data: T, texts: string[]): T
```

## Rules
- **load-empty**: when `store.read(spec.file)` gives null, `loadFile` resolves to `spec.empty()`.
- **load**: otherwise it resolves to `spec.parse` of the text; when that throws, `loadFile` rejects with the same error.
- **save-new**: when there is no file yet, `saveFile` writes `spec.serialise(data)` to `spec.file` and resolves to `data`.
- **save-merge**: when there is a file that `spec.parse` can read, it writes `spec.serialise(spec.merge(data, stored))` to `spec.file` and resolves to the merged data.
- **save-unreadable**: when `spec.parse` throws and `replaceUnreadable` is false (the default), `saveFile` rejects with `spec.blocked()` and writes nothing.
- **save-replace**: when `spec.parse` throws and `replaceUnreadable` is true, `saveFile` first writes the unreadable text, unchanged, to `spec.unreadableFile` (so nothing is lost), then writes `spec.serialise(data)` to `spec.file` and resolves to `data`.
- **save-write-fails**: only `spec.parse` counts as "cannot be read": when `store.write` rejects while saving merged data, `saveFile` rejects with that same error, not `spec.blocked()`, and writes nothing to `spec.unreadableFile`.

- **merge-shared**: `mergeShared` starts from `data` and, for each text in order, merges it in with `spec.merge(current, spec.parse(text))`. A text that `spec.parse` throws on is skipped, never an error: someone else's file must not stop this person's app. With no texts it returns `data` unchanged. This is how a shared app takes in the other person's changes (#282 (Apps: share an app with another person through Google Drive, merged automatically)).

## Shape
The whole file, exactly:
```ts
import type { TextStore } from './storage.ts'

/** How one app's data file is named, read, written and merged. */
export interface DataFile<T> {
  /** For example `menu.json`. */
  file: string
  /** Where an unreadable file is kept, unchanged, for example `menu.unreadable.json`. */
  unreadableFile: string
  /** The data when there is no file yet. */
  empty: () => T
  /** Reads the file's text; throws when it is not the app's data. */
  parse: (text: string) => T
  serialise: (data: T) => string
  /** Merges the data being saved with the data already in the file. */
  merge: (mine: T, stored: T) => T
  /** The error to reject with when the file cannot be read and may not be replaced. */
  blocked: () => Error
}

export async function loadFile<T>(store: TextStore, spec: DataFile<T>): Promise<T> {
  const text = await store.read(spec.file)
  return text === null ? spec.empty() : spec.parse(text)
}

export async function saveFile<T>(store: TextStore, spec: DataFile<T>, data: T, replaceUnreadable = false): Promise<T> {
  const text = await store.read(spec.file)
  if (text === null) {
    await store.write(spec.file, spec.serialise(data))
    return data
  }
  let stored: T
  try {
    stored = spec.parse(text)
  } catch {
    if (!replaceUnreadable) throw spec.blocked()
    await store.write(spec.unreadableFile, text)
    await store.write(spec.file, spec.serialise(data))
    return data
  }
  const merged = spec.merge(data, stored)
  await store.write(spec.file, spec.serialise(merged))
  return merged
}

/** Merges the text of other people's shared copies of the file into `data`; a copy that cannot be read is skipped. */
export function mergeShared<T>(spec: DataFile<T>, data: T, texts: string[]): T {
  let merged = data
  for (const text of texts) {
    let theirs: T
    try {
      theirs = spec.parse(text)
    } catch {
      continue
    }
    merged = spec.merge(merged, theirs)
  }
  return merged
}
```
Only the `parse` call is inside the `try`: a failed write or merge is passed on as it is.

## Out of scope
Choosing the storage, retrying, the shape of any app's data (each app's `persist.ts` gives its own `DataFile`).
