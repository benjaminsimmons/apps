import type { TextStore } from '../shared/storage.ts'
import type { SaveState } from '../shared/TopBar.tsx'
import { todayString } from '../shared/dates.ts'
import { systemClock, type Saving } from '../shared/useSavedData.ts'
import { useSharedData, type Watch } from '../shared/useSharedData.ts'
import { MenuError, emptyMenu } from './types.ts'
import type { DateString, MenuData } from './types.ts'
import { exportJson, mergeData, parseJson } from './transfer.ts'
import { DATA_FILE, loadData, saveData } from './persist.ts'

export { systemClock }

export type Change = (data: MenuData, now: Date) => MenuData

export interface MenuApi {
  data: MenuData
  loaded: boolean
  today: DateString
  message: string
  saveState: SaveState
  /** With `replaceUnreadable` true, this change's save may replace a menu file that could not be read (restore uses it). */
  run(change: Change, replaceUnreadable?: boolean): boolean
  clearMessage(): void
  /** When the other people's copies were last merged in; null before the first time, and always without `others`. */
  syncedAt: Date | null
  /** Saves what is waiting, then merges the other people's copies in straight away. */
  syncNow(): void
}

export const LOAD_FAILED = 'Your saved meals could not be read. Restore a backup from Import and export.'

const SAVING: Saving<MenuData> = {
  file: DATA_FILE, parse: parseJson, serialise: exportJson,
  empty: emptyMenu, load: loadData, save: saveData, merge: mergeData, errorType: MenuError, loadFailed: LOAD_FAILED,
}

/** Menu planner's data, loaded from `store` and saved after every change, with other people's shared copies merged in. */
export function useMenu(store: TextStore, clock: () => Date = systemClock, others?: () => Promise<string[]>, watch?: Watch): MenuApi {
  const { data, loaded, message, saveState, run, clearMessage, syncedAt, syncNow } = useSharedData(store, SAVING, clock, others, watch)
  return { data, loaded, today: todayString(clock()), message, saveState, run, clearMessage, syncedAt, syncNow }
}
