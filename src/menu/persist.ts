import type { TextStore } from '../shared/storage.ts'
import { loadFile, mergeShared, saveFile, type DataFile } from '../shared/persist.ts'
import { emptyMenu, MenuError, type MenuData } from './types.ts'
import { exportJson, mergeData, parseJson } from './transfer.ts'

export const DATA_FILE = 'menu.json'
/** Where an unreadable menu file is kept, unchanged, when a restored backup replaces it. */
export const UNREADABLE_FILE = 'menu.unreadable.json'
export const SAVE_BLOCKED = 'Your saved meals could not be read, so Menu planner has not saved over them. Restore a backup from Import and export.'

const MENU_FILE: DataFile<MenuData> = {
  file: DATA_FILE,
  unreadableFile: UNREADABLE_FILE,
  empty: emptyMenu,
  parse: parseJson,
  serialise: exportJson,
  merge: mergeData,
  blocked: () => new MenuError(SAVE_BLOCKED),
}

export function loadData(store: TextStore): Promise<MenuData> {
  return loadFile(store, MENU_FILE)
}

export function saveData(store: TextStore, data: MenuData, replaceUnreadable = false): Promise<MenuData> {
  return saveFile(store, MENU_FILE, data, replaceUnreadable)
}

/** Merges other people's shared copies of the menu file into `data`, skipping any that cannot be read. */
export function mergeOthers(data: MenuData, texts: string[]): MenuData {
  return mergeShared(MENU_FILE, data, texts)
}
