import { useCallback } from 'react'
import type { TextStore } from '../shared/storage.ts'
import type { SaveState } from '../shared/TopBar.tsx'
import { todayString } from '../shared/dates.ts'
import { systemClock, type Saving } from '../shared/useSavedData.ts'
import type { SharingApi } from '../shared/sharing.ts'
import { useSharedData, type Watch } from '../shared/useSharedData.ts'
import type { ShareState } from '../shared/useSharing.ts'
import { MenuError, emptyMenu } from './types.ts'
import type { DateString, MenuData } from './types.ts'
import { exportJson, mergeData, parseJson } from './transfer.ts'
import { DATA_FILE, loadData, saveData } from './persist.ts'
import { stampWeeks } from './weekChanges.ts'
import { SHARE_MEALS } from './shareMeals.ts'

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
  /** When the other people's changes were last brought in; null before the first time, and always without sharing. */
  syncedAt: Date | null
  /** Saves what is waiting, then brings the other people's changes in straight away. */
  syncNow(): void
  /** Sharing with other people; null when nothing can be shared. */
  share: ShareState | null
}

export const LOAD_FAILED = 'Your saved meals could not be read. Restore a backup from Import and export.'

export const MENU_SAVING: Saving<MenuData> = {
  file: DATA_FILE, parse: parseJson, serialise: exportJson,
  empty: emptyMenu, load: loadData, save: saveData, merge: mergeData, errorType: MenuError, loadFailed: LOAD_FAILED,
}

/** Menu planner's data, loaded from `store` and saved after every change, with what other people share brought in. */
export function useMenu(store: TextStore, clock: () => Date = systemClock, sharing?: SharingApi | null, watch?: Watch): MenuApi {
  const { data, loaded, message, saveState, run, clearMessage, syncedAt, syncNow, share } = useSharedData(store, MENU_SAVING, SHARE_MEALS, clock, sharing, watch)
  // Every change goes through here, so none can forget to time what it changed in the week.
  const timed = useCallback((change: Change, replaceUnreadable?: boolean) => run((d, now) => stampWeeks(d, change(d, now), now), replaceUnreadable), [run])
  return { data, loaded, today: todayString(clock()), message, saveState, run: timed, clearMessage, syncedAt, syncNow, share }
}
