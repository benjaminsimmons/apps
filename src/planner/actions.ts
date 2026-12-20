import type { Change } from './usePlanner.ts'
import { taskActions, type TaskActions } from './taskActions.ts'
import { listActions, type ListActions } from './listActions.ts'
import { planActions, type PlanActions } from './planActions.ts'
import { dataActions, type DataActions } from './dataActions.ts'
import { fieldActions, type FieldActions } from './fieldActions.ts'
import { searchActions, type SearchActions } from './searchActions.ts'

export type { View } from './taskActions.ts'

/** Everything the pages can do to the data. */
export interface Actions extends TaskActions, ListActions, PlanActions, DataActions, FieldActions, SearchActions {}

export function plannerActions(run: (change: Change, replaceUnreadable?: boolean) => boolean, newId: () => string): Actions {
  return { ...taskActions(run, newId), ...listActions(run, newId), ...planActions(run, newId), ...dataActions(run, newId), ...fieldActions(run, newId), ...searchActions(run) }
}
