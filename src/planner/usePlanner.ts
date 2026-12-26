import { useCallback, useEffect, useMemo, useState } from 'react'
import type { TextStore } from '../shared/storage.ts'
import type { SaveState } from '../shared/TopBar.tsx'
import { systemClock, useSavedData, type Saving } from '../shared/useSavedData.ts'
import type { DateString, PlannerData } from './types.ts'
import { emptyData, PlannerError } from './lists.ts'
import { todayString } from './dates.ts'
import { DATA_FILE, loadCounted, loadData, saveData } from './persist.ts'
import { exportJson, mergeData, parseJson } from './transfer.ts'
import type { CopyMerge } from './copyMerge.ts'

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
  /** When Claude's copy was last merged in and how many records it brought; undefined until a read merges it in. */
  copyMerge: CopyMerge | undefined
}

/** How often the file is read again while the page is open: once a minute. */
export const REFRESH_MS = 60_000
export const LOAD_FAILED = 'Your saved tasks could not be read. Restore a backup from Import and export.'

const SAVING: Saving<PlannerData> = {
  file: DATA_FILE, parse: parseJson, serialise: exportJson,
  empty: emptyData, load: loadData, save: saveData, merge: mergeData, errorType: PlannerError, loadFailed: LOAD_FAILED,
}

/** A load that also records when Claude's copy was merged in, and what it brought. */
function counted(record: (merge: CopyMerge) => void) {
  return (store: TextStore, now: Date): Promise<PlannerData> => loadCounted(store, now).then((loaded) => {
    if (loaded.claude !== null) record({ at: now.toISOString(), changes: loaded.claude })
    return loaded.data
  })
}

/** Planner's data, loaded from `store`, saved after every change, and read again once a minute for changes made elsewhere. */
export function usePlanner(store: TextStore, clock: () => Date = systemClock): PlannerApi {
  const [copyMerge, setCopyMerge] = useState<CopyMerge | undefined>(undefined)
  const saving = useMemo(() => ({ ...SAVING, load: counted(setCopyMerge) }), [])
  const { data, loaded, message, saveState, run, clearMessage, current, take, hasLoaded, isSaving, whenSaved, syncNow } = useSavedData(store, saving, clock)

  useEffect(() => {
    if (store.device !== undefined) return   // the sync engine reads it again
    const refresh = () => {
      if (!hasLoaded() || isSaving() || document.visibilityState === 'hidden') return
      counted(setCopyMerge)(store, clock()).then((stored) => {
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
    syncNow() ?? whenSaved()
      .then(() => counted(setCopyMerge)(store, clock()))
      .then((stored) => {
        const next = mergeData(current(), stored)
        if (exportJson(next) === exportJson(current())) return 'Up to date'
        take(next)
        return 'Updated'
      }, () => 'Could not read the file'), [store, clock, current, take, whenSaved, syncNow])

  return { data, loaded, today: todayString(clock()), message, saveState, run, clearMessage, refresh, copyMerge }
}
