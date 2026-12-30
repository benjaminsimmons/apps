import { useCallback, useEffect, useMemo, useState } from 'react'
import type { TextStore } from '../shared/storage.ts'
import type { SaveState } from '../shared/TopBar.tsx'
import { systemClock, type Saving } from '../shared/useSavedData.ts'
import type { SharingApi } from '../shared/sharing.ts'
import { useSharedData } from '../shared/useSharedData.ts'
import type { ShareState } from '../shared/useSharing.ts'
import { SHARE_LISTS } from './shareLists.ts'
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
  /** When the other people's changes were last brought in; null before the first time, and always without sharing. */
  syncedAt: Date | null
  /** Saves what is waiting, then brings the other people's changes in straight away. */
  syncNow(): void
  /** Sharing with other people; null when nothing can be shared. */
  share: ShareState | null
}

/** How often the file is read again while the page is open: once a minute. */
export const REFRESH_MS = 60_000
export const LOAD_FAILED = 'Your saved tasks could not be read. Restore a backup from Import and export in Planner.'

export const PLANNER_SAVING: Saving<PlannerData> = {
  file: DATA_FILE, parse: parseJson, serialise: exportJson,
  empty: emptyData, load: loadData, save: saveData, merge: mergeData, errorType: PlannerError, loadFailed: LOAD_FAILED,
}

/** Loads that also record when Claude's copy was merged in and what it brought, and remember whether the agents' copies
 * brought anything the person's own file does not hold yet. */
function countedLoads(record: (merge: CopyMerge) => void) {
  let unsaved = false
  const load = (store: TextStore, now: Date): Promise<PlannerData> => loadCounted(store, now).then((loaded) => {
    if (loaded.claude !== null) record({ at: now.toISOString(), changes: loaded.claude })
    unsaved ||= loaded.unsaved
    return loaded.data
  })
  /** Saves what the copies brought to the person's file at once, not with their next change, so every other reader of
   * that file (another device, a Claude cloud session) has it too. Call it once the page holds what was loaded. */
  const saveBrought = (save: () => void) => {
    if (!unsaved) return
    unsaved = false
    save()
  }
  return { load, saveBrought }
}

/** Planner's data, loaded from `store`, saved after every change, and read again once a minute for changes made elsewhere. */
export function usePlanner(store: TextStore, clock: () => Date = systemClock, sharing?: SharingApi | null): PlannerApi {
  const [copyMerge, setCopyMerge] = useState<CopyMerge | undefined>(undefined)
  const [{ load, saveBrought }] = useState(() => countedLoads(setCopyMerge))
  const saving = useMemo(() => ({ ...PLANNER_SAVING, load }), [load])
  const { data, loaded, message, saveState, run, clearMessage, save, current, take, hasLoaded, isSaving, whenSaved, syncFile, syncedAt, syncNow, share } = useSharedData(store, saving, SHARE_LISTS, clock, sharing, undefined, saveBrought)

  useEffect(() => {
    if (store.device !== undefined) return   // the sync engine reads it again
    const refresh = () => {
      if (!hasLoaded() || isSaving() || document.visibilityState === 'hidden') return
      load(store, clock()).then((stored) => {
        if (isSaving()) return
        const next = mergeData(current(), stored)
        if (exportJson(next) !== exportJson(current())) take(next)
        saveBrought(save)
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
  }, [store, clock, load, saveBrought, save, current, take, hasLoaded, isSaving])

  const refresh = useCallback((): Promise<string> =>
    syncFile() ?? whenSaved()
      .then(() => load(store, clock()))
      .then((stored) => {
        const next = mergeData(current(), stored)
        const same = exportJson(next) === exportJson(current())
        if (!same) take(next)
        saveBrought(save)
        return same ? 'Up to date' : 'Updated'
      }, () => 'Could not read the file'), [store, clock, load, saveBrought, save, current, take, whenSaved, syncFile])

  return { data, loaded, today: todayString(clock()), message, saveState, run, clearMessage, refresh, copyMerge, syncedAt, syncNow, share }
}
