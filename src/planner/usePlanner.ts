import { useCallback, useEffect } from 'react'
import type { TextStore } from '../shared/storage.ts'
import type { SaveState } from '../shared/TopBar.tsx'
import { systemClock, useSavedData, type Saving } from '../shared/useSavedData.ts'
import type { DateString, PlannerData } from './types.ts'
import { emptyData, PlannerError } from './lists.ts'
import { todayString } from './dates.ts'
import { loadData, saveData } from './persist.ts'
import { exportJson, mergeData } from './transfer.ts'

export { systemClock }

export type Change = (data: PlannerData, now: Date) => PlannerData

export interface PlannerApi {
  data: PlannerData
  loaded: boolean
  today: DateString
  message: string
  saveState: SaveState
  run(change: Change, replaceUnreadable?: boolean): boolean
  clearMessage(): void
  /** Reads the file again now, after any save in progress, and says what happened. */
  refresh(): Promise<string>
}

/** How often the file is read again while the page is open: once a minute. */
export const REFRESH_MS = 60_000
export const LOAD_FAILED = 'Your saved tasks could not be read. Restore a backup from Import and export.'

const SAVING: Saving<PlannerData> = {
  empty: emptyData, load: loadData, save: saveData, merge: mergeData, errorType: PlannerError, loadFailed: LOAD_FAILED,
}

/** Planner's data, loaded from `store`, saved after every change, and read again once a minute for changes made elsewhere. */
export function usePlanner(store: TextStore, clock: () => Date = systemClock): PlannerApi {
  const { data, loaded, message, saveState, run, clearMessage, current, take, hasLoaded, isSaving, whenSaved } = useSavedData(store, SAVING, clock)

  useEffect(() => {
    const refresh = () => {
      if (!hasLoaded() || isSaving() || document.visibilityState === 'hidden') return
      loadData(store, clock()).then((stored) => {
        if (isSaving()) return
        const next = mergeData(current(), stored)
        if (exportJson(next) === exportJson(current())) return
        take(next)
      }, () => undefined)
    }
    const onVisible = () => { if (document.visibilityState === 'visible') refresh() }
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', onVisible)
    const timer = window.setInterval(refresh, REFRESH_MS)
    return () => {
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', onVisible)
      window.clearInterval(timer)
    }
  }, [store, clock, current, take, hasLoaded, isSaving])

  const refresh = useCallback((): Promise<string> =>
    whenSaved()
      .then(() => loadData(store, clock()))
      .then((stored) => {
        const next = mergeData(current(), stored)
        if (exportJson(next) === exportJson(current())) return 'Up to date'
        take(next)
        return 'Updated'
      }, () => 'Could not read the file'), [store, clock, current, take, whenSaved])

  return { data, loaded, today: todayString(clock()), message, saveState, run, clearMessage, refresh }
}
