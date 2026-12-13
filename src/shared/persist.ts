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
