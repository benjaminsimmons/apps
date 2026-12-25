# planner selectPick.ts

**File:** `src/planner/selectPick.ts`
**Tests:** `tests/planner-selectPick.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/sprintPick.ts`

## Purpose
What the selecting page has decided for each task ("Copy sprint planning layout and method for working through a list or search results to select items then allow actions on selected tasks"): the tasks under Not decided, Selected and Not selected, and the moves between them. Pure; kept on the page only, never saved.

## Interface
```ts
import type { Task } from './types.ts'
import type { PickFilter } from './sprintPick.ts'

/** What has been decided for each task, by id: `in` selected, `out` not selected. A task not in it is not decided. */
export type Picks = Record<string, 'in' | 'out'>

/** The page's three filters, in the order shown. */
export const SELECT_FILTERS: { filter: PickFilter; label: string }[] = [
  { filter: 'undecided', label: 'Not decided' },
  { filter: 'in', label: 'Selected' },
  { filter: 'out', label: 'Not selected' },
]

/** The text of the button that moves a task to each filter. */
export const SELECT_MOVES: Record<PickFilter, string> = { undecided: 'Back to not decided', in: 'Select', out: 'Leave out' }

/** The tasks under one filter, in the order of `tasks`. */
export function pickedRows(tasks: Task[], picks: Picks, filter: PickFilter): Task[]
/** How many of `tasks` each filter holds. */
export function pickedCounts(tasks: Task[], picks: Picks): Record<PickFilter, number>
/** The picks with one task moved; `picks` itself is not changed. */
export function pickOne(picks: Picks, taskId: string, to: PickFilter): Picks
/** Every task of `tasks` not decided becomes selected. */
export function pickAll(tasks: Task[], picks: Picks): Picks
/** Every selected task goes back to not decided. */
export function pickNone(picks: Picks): Picks
/** The ids of the selected tasks, in the order of `tasks`. */
export function selectedIds(tasks: Task[], picks: Picks): string[]
```

## Rules
- **names**: `SELECT_FILTERS` and `SELECT_MOVES` are exactly as in the Interface.
- **rows**: a task is under `in` or `out` when `picks` holds that for its id, otherwise under `undecided`. `pickedRows` keeps the order of `tasks`; picks for ids not in `tasks` are ignored, by `pickedCounts` too. Example: tasks a, b, c with `{ c: 'in', a: 'out', gone: 'in' }` gives Not decided [b], Selected [c], Not selected [a], counts `{ undecided: 1, in: 1, out: 1 }`.
- **pick-one**: `pickOne` returns a new object: `in` or `out` sets the task's pick, `undecided` removes its key. Example: `pickOne({ a: 'in', b: 'out' }, 'a', 'undecided')` gives `{ b: 'out' }`.
- **pick-all**: `pickAll` sets `in` for every task of `tasks` with no pick; `out` picks stay. Example: tasks a, b, c with `{ b: 'out' }` gives `{ a: 'in', b: 'out', c: 'in' }`.
- **pick-none**: `pickNone` removes every `in` pick; `out` picks stay. Example: `{ a: 'in', b: 'out', c: 'in' }` gives `{ b: 'out' }`.
- **selected**: `selectedIds` is `pickedRows(tasks, picks, 'in')` as ids.

## Out of scope
Saving picks; the screens.

## Exact code
Tested in a scratch copy; the runner applies it.

```
/** What the selecting page has decided for each task: Not decided, Selected or Not selected, and the moves between
 * them ("Copy sprint planning layout and method for working through a list or search results to select items then allow
 * actions on selected tasks"). Pure; kept on the page only, never saved. */
import type { Task } from './types.ts'
import type { PickFilter } from './sprintPick.ts'

/** What has been decided for each task, by id: `in` selected, `out` not selected. A task not in it is not decided. */
export type Picks = Record<string, 'in' | 'out'>

/** The page's three filters, in the order shown. */
export const SELECT_FILTERS: { filter: PickFilter; label: string }[] = [
  { filter: 'undecided', label: 'Not decided' },
  { filter: 'in', label: 'Selected' },
  { filter: 'out', label: 'Not selected' },
]

/** The text of the button that moves a task to each filter. */
export const SELECT_MOVES: Record<PickFilter, string> = { undecided: 'Back to not decided', in: 'Select', out: 'Leave out' }

const filterOf = (picks: Picks, id: string): PickFilter => picks[id] ?? 'undecided'

/** The tasks under one filter, in the order of `tasks`. */
export function pickedRows(tasks: Task[], picks: Picks, filter: PickFilter): Task[] {
  return tasks.filter((t) => filterOf(picks, t.id) === filter)
}

/** How many of `tasks` each filter holds. */
export function pickedCounts(tasks: Task[], picks: Picks): Record<PickFilter, number> {
  const counts: Record<PickFilter, number> = { undecided: 0, in: 0, out: 0 }
  for (const t of tasks) counts[filterOf(picks, t.id)] += 1
  return counts
}

/** The picks with one task moved; `picks` itself is not changed. */
export function pickOne(picks: Picks, taskId: string, to: PickFilter): Picks {
  const next: Picks = { ...picks }
  if (to === 'undecided') delete next[taskId]
  else next[taskId] = to
  return next
}

/** Every task of `tasks` not decided becomes selected. */
export function pickAll(tasks: Task[], picks: Picks): Picks {
  const next: Picks = { ...picks }
  for (const t of tasks) if (next[t.id] === undefined) next[t.id] = 'in'
  return next
}

/** Every selected task goes back to not decided. */
export function pickNone(picks: Picks): Picks {
  const next: Picks = {}
  for (const [id, pick] of Object.entries(picks)) if (pick === 'out') next[id] = pick
  return next
}

/** The ids of the selected tasks, in the order of `tasks`. */
export function selectedIds(tasks: Task[], picks: Picks): string[] {
  return pickedRows(tasks, picks, 'in').map((t) => t.id)
}
```
