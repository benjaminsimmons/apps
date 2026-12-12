import type { TextStore } from '../shared/storage.ts'
import type { MenuData } from './types.ts'
import { parseJson, exportJson, mergeData } from './transfer.ts'
import { emptyMenu, MenuError } from './types.ts'

export const DATA_FILE = 'menu.json'
/** Where an unreadable menu file is kept, unchanged, when a restored backup replaces it. */
export const UNREADABLE_FILE = 'menu.unreadable.json'
export const SAVE_BLOCKED = 'Your saved meals could not be read, so Menu planner has not saved over them. Restore a backup from Import and export.'

export async function loadData(store: TextStore): Promise<MenuData> {
  const text = await store.read(DATA_FILE)
  if (text === null) {
    return emptyMenu()
  }
  return parseJson(text)
}

export async function saveData(store: TextStore, data: MenuData, replaceUnreadable = false): Promise<MenuData> {
  const text = await store.read(DATA_FILE)
  if (text === null) {
    await store.write(DATA_FILE, exportJson(data))
    return data
  }
  
  try {
    const stored = parseJson(text)
    const merged = mergeData(data, stored)
    await store.write(DATA_FILE, exportJson(merged))
    return merged
  } catch {
    if (!replaceUnreadable) {
      throw new MenuError(SAVE_BLOCKED)
    }
    
    // Save the unreadable text to UNREADABLE_FILE first
    await store.write(UNREADABLE_FILE, text)
    // Then write the new data
    await store.write(DATA_FILE, exportJson(data))
    return data
  }
}
