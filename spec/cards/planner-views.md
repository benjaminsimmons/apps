# planner views.ts

**File:** `src/planner/views.ts`
**Tests:** `tests/planner-views.test.ts`
**Depends on:** `src/planner/types.ts`, `src/shared/records.ts`

## Purpose
Picks the tasks each screen shows: My Day, Important, Planned, a list, and search. Pure functions; they never change data.
"Live" below means not marked `deleted: true` (use `live` from `records.ts`). A live task must also belong to a live list:
every function below starts from `shownTasks(data)`, a private helper that keeps the live tasks whose `listId` is the id of a live list.

## Interface
```ts
import type { DateString, PlannerData, PlannerList, Task } from './types.ts'

export function liveLists(data: PlannerData): PlannerList[]
export function listTasks(data: PlannerData, listId: string): Task[]
export function myDayTasks(data: PlannerData, today: DateString): Task[]
export function importantTasks(data: PlannerData): Task[]
export function plannedTasks(data: PlannerData): Task[]
export function searchTasks(data: PlannerData, query: string): Task[]
export function splitDone(tasks: Task[]): { open: Task[]; done: Task[] }
export function openCount(tasks: Task[]): number
export function overdueTasks(data: PlannerData, today: DateString): Task[]
```

## Rules
- **live-lists**: `liveLists` returns the live lists sorted by `rank` (smallest first); lists with no `rank` come after the ranked ones; lists with the same rank, or none, keep their order in the file (#337 (Planner: a stored list order that Claude can set and the open app picks up)).
- **list-tasks**: the live tasks whose `listId` is `listId`, sorted by `rank` (smallest first); tasks with no `rank` come after the ranked ones; tasks with the same rank, or none, keep their order (#327 (Planner: reorder tasks by hand and keep the order)). Tasks of a deleted list are never shown by any function here.
- **my-day**: the live tasks whose `due` equals `today`, done or not, in order. My Day is a filter of the tasks due today, not a hand-picked list (Planner: My Day shows every task due today, as a filter); a task's `myDay` field no longer matters here.
- **important**: the live tasks with `important: true` that are not done, sorted by `importantRank` (smallest first); tasks without one come after, in file order (#343 (Planner: drag starred tasks into their own order in Important)).
- **planned**: the live tasks with a `due` date that are not done, sorted by `due` (earliest first); tasks with the same due date keep their order.
- **search**: the live tasks whose title or notes contain `query`, ignoring case and the spaces around `query`. A blank query gives `[]`.
- **split-done**: `open` is the tasks not done, in order; `done` is the done tasks, latest `completedAt` first.
- **open-count**: the number of tasks not done.
- **overdue**: the live tasks not done whose `due` is before `today`, sorted by `due`.

## Out of scope
Changing data, counting steps.
