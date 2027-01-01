import type { Change } from './usePlanner.ts'
import type { PlannerData } from './types.ts'
import { taskActions, type TaskActions } from './taskActions.ts'
import { listActions, type ListActions } from './listActions.ts'
import { planActions, type PlanActions } from './planActions.ts'
import { dataActions, type DataActions } from './dataActions.ts'
import { fieldActions, type FieldActions } from './fieldActions.ts'
import { searchActions, type SearchActions } from './searchActions.ts'
import { proposalActions, type ProposalActions } from './proposalActions.ts'
import { waitingActions, type WaitingActions } from './waitingActions.ts'
import { imageActions, type ImageActions } from './imageActions.ts'
import { workActions, type WorkActions } from './workActions.ts'
import { agentActions, type AgentActions } from './agentActions.ts'
import { sprintPickActions, type SprintPickActions } from './sprintPickActions.ts'
import { keepSprints } from './plannerOnly.ts'
import { afterEdit } from './editTimes.ts'

export type { View } from './taskActions.ts'

/** Everything the pages can do to the data. */
export interface Actions extends TaskActions, ListActions, PlanActions, DataActions, FieldActions, SearchActions, ProposalActions, WaitingActions, ImageActions, WorkActions, AgentActions, SprintPickActions {}

export function plannerActions(runChange: (change: Change, replaceUnreadable?: boolean) => boolean, newId: () => string, app = 'planner'): Actions {
  // An edit always beats the version it changed, even one dated later than now (editTimes.ts).
  // In App Builder a sprint stays one when its last development task leaves it (plannerOnly.ts). Planner marks nothing, so undoing there puts a Focus plan back.
  const keep = app === 'builder' ? keepSprints : (_: PlannerData, after: PlannerData) => after
  const run = (change: Change, replaceUnreadable?: boolean): boolean => runChange((data, now) => afterEdit(data, keep(data, change(data, now), now), now), replaceUnreadable)
  return { ...taskActions(run, newId), ...listActions(run, newId), ...planActions(run, newId), ...dataActions(run, newId), ...fieldActions(run, newId), ...searchActions(run), ...proposalActions(run, newId), ...waitingActions(run), ...imageActions(run, newId), ...workActions(run), ...agentActions(run), ...sprintPickActions(run) }
}
