# planner sprintPick.ts

**File:** `src/planner/sprintPick.ts`
**Tests:** `tests/planner-sprintPick.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/planViews.ts`, `src/planner/query.ts`, `src/planner/estimates.ts`, `src/shared/records.ts`

## Purpose
Plan a sprint with taps only ("Sprint planning mode for iphone"): the tasks of the plan's saved search, sorted into Not decided, In plan and Not in plan, and the moves between them. Pure.

## Interface
As in the exact code below.

## Rules
- **filters**: In plan is every open task whose `focusId` is the plan; Not in plan, the open tasks in the plan's `leftOut` and not in it; Not decided, the open tasks the plan's saved search (`searchId`) finds that are neither. No search chosen: nothing to decide.
- **other-plan**: a row names the other open plan a task is in; In plan moves it here.
- **decide**: In plan sets `focusId`; Not in plan clears it and adds the id to `leftOut`; Not decided does neither. Each record changed is touched, so it wins a merge.
- **search**: `chooseSearch` keeps the saved search on the plan (`searchId`, null for none), touching the plan.
- **size-line**: "In plan: N tasks", then each size with a task, such as "M 1".

## Out of scope
Writing Planner files other than through the actions.

## Exact code
Tested in a scratch copy; the runner applies it.

```
/** Plan a sprint with taps only ("Sprint planning mode for iphone"): the tasks of one saved search, sorted into a Focus
 * plan's three filters, Not decided, In plan and Not in plan, and the moves between them. Pure: data in, data out. */
import type { FocusPlan, PlannerData, Task } from './types.ts'
import { openPlans } from './planViews.ts'
import { liveSearches, runSearch } from './query.ts'
import { SIZES } from './estimates.ts'
import { live, touch } from '../shared/records.ts'

/** One of the page's three filters. */
export type PickFilter = 'undecided' | 'in' | 'out'

export const FILTERS: { filter: PickFilter; label: string }[] = [
  { filter: 'undecided', label: 'Not decided' },
  { filter: 'in', label: 'In plan' },
  { filter: 'out', label: 'Not in plan' },
]

/** A task on the page, and the name of the other open plan it is in, if any. */
export interface PickRow {
  task: Task
  otherPlan: string | null
}

/** The plan as the page uses it: the tasks left out of it and the saved search it picks from, both kept on the plan. */
export type PickPlan = FocusPlan & { leftOut?: string[]; searchId?: string | null }

const open = (t: Task): boolean => !t.done && t.deleted !== true

function planOf(data: PlannerData, planId: string): PickPlan | undefined {
  return live(data.plans).find((p) => p.id === planId) as PickPlan | undefined
}

/** The open tasks the plan's saved search finds; none while no search is chosen or it has gone. */
export function candidates(data: PlannerData, planId: string): Task[] {
  const search = liveSearches(data).find((s) => s.id === planOf(data, planId)?.searchId)
  return search === undefined ? [] : runSearch(data, search).filter(open)
}

/** The tasks under one filter: In plan is every open task in the plan; Not in plan, those left out of it;
 * Not decided, the search's tasks that are neither. */
export function pickRows(data: PlannerData, planId: string, filter: PickFilter): PickRow[] {
  const plan = planOf(data, planId)
  const out = new Set(plan?.leftOut ?? [])
  const tasks = live(data.tasks).filter(open)
  const chosen = filter === 'in' ? tasks.filter((t) => t.focusId === planId)
    : filter === 'out' ? tasks.filter((t) => out.has(t.id) && t.focusId !== planId)
      : candidates(data, planId).filter((t) => t.focusId !== planId && !out.has(t.id))
  const names = new Map(openPlans(data).map((p) => [p.id, p.name]))
  return chosen.map((task) => ({ task, otherPlan: task.focusId != null && task.focusId !== planId ? names.get(task.focusId) ?? null : null }))
}

/** How many tasks each filter holds. */
export function pickCounts(data: PlannerData, planId: string): Record<PickFilter, number> {
  return { undecided: pickRows(data, planId, 'undecided').length, in: pickRows(data, planId, 'in').length, out: pickRows(data, planId, 'out').length }
}

/** The plan's size, such as "In plan: 6 tasks · H 1 · M 3 · L 2"; sizes with no task are left out. */
export function sizeLine(data: PlannerData, planId: string): string {
  const tasks = pickRows(data, planId, 'in').map((r) => r.task)
  const sizes = SIZES.map(({ size }) => [size, tasks.filter((t) => t.estimate === size).length] as const).filter(([, n]) => n > 0)
  return ['In plan: ' + tasks.length + (tasks.length === 1 ? ' task' : ' tasks'), ...sizes.map(([s, n]) => s + ' ' + n)].join(' · ')
}

/** Moves the task to the filter: In plan puts it in this plan (from any other); Not in plan takes it out and
 * remembers it was left out; Not decided does neither. Each record that changes gets its own change time. */
export function decide(data: PlannerData, planId: string, taskId: string, to: PickFilter, now: Date): PlannerData {
  const plan = planOf(data, planId)
  if (plan === undefined) return data
  const was = plan.leftOut ?? []
  const leftOut = to === 'out' ? [...new Set([...was, taskId])] : was.filter((id) => id !== taskId)
  const focus = (t: Task): Task => {
    if (t.id !== taskId) return t
    if (to === 'in' && t.focusId !== planId) return touch({ ...t, focusId: planId }, now)
    if (to !== 'in' && t.focusId === planId) return touch({ ...t, focusId: null }, now)
    return t
  }
  const plans = leftOut.length === was.length && leftOut.every((id, i) => id === was[i]) ? data.plans
    : data.plans.map((p) => (p.id === planId ? touch({ ...p, leftOut } as PickPlan, now) : p))
  return { ...data, plans, tasks: data.tasks.map(focus) }
}

/** Chooses the saved search the plan picks from, kept on the plan with its change time; null for none. */
export function chooseSearch(data: PlannerData, planId: string, searchId: string | null, now: Date): PlannerData {
  return { ...data, plans: data.plans.map((p) => (p.id === planId ? touch({ ...p, searchId } as PickPlan, now) : p)) }
}

/** The saved search the plan picks from, or null. */
export function searchOf(data: PlannerData, planId: string): string | null {
  return planOf(data, planId)?.searchId ?? null
}
```
