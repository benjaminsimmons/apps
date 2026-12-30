import type { TextStore } from '../shared/storage.ts'
import { todayString } from '../shared/dates.ts'
import { systemClock, type Saving } from '../shared/useSavedData.ts'
import type { SharingApi } from '../shared/sharing.ts'
import { useSharedData, type Watch } from '../shared/useSharedData.ts'
import { RetirementError, emptyRetirement, type RetirementData } from './types.ts'
import { exportJson, mergeData, parseJson } from './transfer.ts'
import { DATA_FILE, loadData, saveData } from './persist.ts'
import { SHARE_SCENARIOS } from './shareScenarios.ts'

export const LOAD_FAILED = 'Your saved scenarios could not be read. Restore a backup from Import and export.'

export const RETIREMENT_SAVING: Saving<RetirementData> = {
  file: DATA_FILE, parse: parseJson, serialise: exportJson,
  empty: emptyRetirement, load: loadData, save: saveData, merge: mergeData, errorType: RetirementError, loadFailed: LOAD_FAILED,
}

/** Retirement planner's scenarios, loaded from `store` and saved after every change, with what other people share brought in. */
export function useRetirement(store: TextStore, clock: () => Date = systemClock, sharing?: SharingApi | null, watch?: Watch) {
  const { data, loaded, message, saveState, run, clearMessage, syncedAt, syncNow, share } = useSharedData(store, RETIREMENT_SAVING, SHARE_SCENARIOS, clock, sharing, watch)
  return { data, loaded, today: todayString(clock()), message, saveState, run, clearMessage, syncedAt, syncNow, share }
}
