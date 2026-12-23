# planner sprintReview.ts

**File:** `src/planner/sprintReview.ts`
**Tests:** `tests/planner-sprintReview.test.ts`
**Depends on:** `src/planner/types.ts`, `src/shared/records.ts`

## Purpose
What a Focus plan's sprint review shows: the tasks done in the plan, each with its release note, and the tasks it
carried over, or for a plan not finished yet the tasks not done ("Planner: a sprint review page for a Focus plan").
Pure functions; this is the one place that reads `releaseNote` and `carried` for showing, so it reads them with care
(a file written by hand may hold the wrong type).

## Interface
```ts
import type { FocusPlan, PlannerData, Task } from './types.ts'

export interface ReviewItem {
  task: Task
  /** The name of the task's live list; '' when the list is gone. */
  listName: string
  /** The task's release note, trimmed; '' when it has none. */
  note: string
}

export interface SprintReview {
  plan: FocusPlan
  /** The plan's done tasks, earliest completed first. */
  done: ReviewItem[]
  /** A finished plan: the tasks it carried over. A plan not finished: its tasks not done yet. */
  left: ReviewItem[]
  /** False only for a finished plan with no record of what it carried over (finished before Planner kept one). */
  recorded: boolean
}

export function sprintReview(data: PlannerData, planId: string): SprintReview | null
```

## Rules
- **find-plan**: the plan is the live plan (from `live(data.plans)`, `../shared/records.ts`) whose id is `planId`; when there is none (missing or `deleted: true`) it returns null.
- **done**: `done` holds the live tasks whose `focusId` is the plan's id and that are `done`, sorted by `completedAt`, earliest first (the ISO times compare as text); tasks with a null `completedAt` come last; tasks with the same `completedAt` keep their saved order. Example: completed on 9 March, never, and 2 March give the order 2 March, 9 March, never.
- **left-open**: for a plan that is not `finished`, `left` holds the live tasks whose `focusId` is the plan's id and that are not done, in saved order; `recorded` is true. `carried` is ignored.
- **left-finished**: for a finished plan whose `carried` is an array, `left` holds, in the order of `carried`, the live task for each entry that is a string, leaving out ids with no live task, an id already listed, and tasks that are in `done` (done with this plan's `focusId`); `recorded` is true. Example: `carried: ['left', 'missing', 'left', 'early']`, where `early` is done in the plan, gives only the task `left`.
- **not-recorded**: for a finished plan whose `carried` is not an array (left out, or the wrong type), `left` is `[]` and `recorded` is false.
- **item**: each task becomes `{ task, listName, note }`: `listName` is the name of the live list whose id is `task.listId`, or `''`; `note` is `task.releaseNote` trimmed when it is a string, otherwise `''`.
- **never-mutates**: it never changes `data`.

## Shape
```ts
function item(data: PlannerData, task: Task): ReviewItem {
  const list = live(data.lists).find((l) => l.id === task.listId)
  return { task, listName: list?.name ?? '', note: typeof task.releaseNote === 'string' ? task.releaseNote.trim() : '' }
}
```
Sort `done` with a copy (`[...tasks].sort(...)`), never in place. Read `carried` as `const carried: unknown = plan.carried` and check it with `Array.isArray(carried)`.

## Out of scope
Showing the review (`SprintReviewView.tsx`), saving release notes (`tasks.ts`), writing `carried` (`planChanges.ts`).

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { FocusPlan, PlannerData, Task } from './types.ts'
import { live } from '../shared/records.ts'

export interface ReviewItem {
  task: Task
  /** The name of the task's live list; '' when the list is gone. */
  listName: string
  /** The task's release note, trimmed; '' when it has none. */
  note: string
}

export interface SprintReview {
  plan: FocusPlan
  /** The plan's done tasks, earliest completed first. */
  done: ReviewItem[]
  /** A finished plan: the tasks it carried over. A plan not finished: its tasks not done yet. */
  left: ReviewItem[]
  /** False only for a finished plan with no record of what it carried over (finished before Planner kept one). */
  recorded: boolean
}

function item(data: PlannerData, task: Task): ReviewItem {
  const list = live(data.lists).find((l) => l.id === task.listId)
  return { task, listName: list?.name ?? '', note: typeof task.releaseNote === 'string' ? task.releaseNote.trim() : '' }
}

function byCompleted(a: Task, b: Task): number {
  if (a.completedAt === b.completedAt) return 0
  if (a.completedAt === null) return 1
  if (b.completedAt === null) return -1
  return a.completedAt < b.completedAt ? -1 : 1
}

/** What a Focus plan's sprint review shows; null for a missing or deleted plan. */
export function sprintReview(data: PlannerData, planId: string): SprintReview | null {
  const plan = live(data.plans).find((p) => p.id === planId)
  if (!plan) return null
  const tasks = live(data.tasks).filter((t) => t.focusId === plan.id)
  const doneTasks = [...tasks.filter((t) => t.done)].sort(byCompleted)
  const done = doneTasks.map((t) => item(data, t))
  if (!plan.finished) {
    return { plan, done, left: tasks.filter((t) => !t.done).map((t) => item(data, t)), recorded: true }
  }
  const carried: unknown = plan.carried
  if (!Array.isArray(carried)) return { plan, done, left: [], recorded: false }
  const seen = new Set<string>()
  const left: ReviewItem[] = []
  for (const id of carried) {
    if (typeof id !== 'string' || seen.has(id)) continue
    const task = live(data.tasks).find((t) => t.id === id)
    if (!task || doneTasks.includes(task)) continue
    seen.add(id)
    left.push(item(data, task))
  }
  return { plan, done, left, recorded: true }
}
```
