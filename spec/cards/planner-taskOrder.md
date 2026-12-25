# planner taskOrder.ts

**File:** `src/planner/taskOrder.ts`
**Tests:** `tests/planner-taskOrder.test.ts`
**Depends on:** `src/planner/order.ts`, `src/planner/views.ts`, `src/planner/types.ts`

## Purpose
Saves a new order for a list's open tasks, as dragging them leaves it (#341 (Planner: drag tasks into
order, keeping the arrows)). The arrows keep using `moveTask` in `tasks.ts`; both set the same `rank`.

## Interface
```ts
import type { PlannerData } from './types.ts'

/** `ids` is every open task of the list, in the new order. */
export function orderTasks(data: PlannerData, listId: string, ids: string[], now: Date): PlannerData
/** `ids` is every task shown in Important, in the new order. */
export function orderImportant(data: PlannerData, ids: string[], now: Date): PlannerData
```

## Rules
- **order**: the list's open live tasks get `rank` 1, 2, 3… in the order of `ids`, through `rerank` from `order.ts`
  with `now.toISOString()`; done tasks, deleted tasks and other lists' tasks are returned untouched (the same objects).
- **only-changed**: a task whose rank is already right keeps its `updatedAt`.
- **checked**: if `ids` is not exactly the list's open live task ids (as `splitDone(listTasks(data, listId)).open`
  gives them), each once, it throws `Error('Name each open task in the list once.')` and changes nothing.
- **important**: `orderImportant` sets `importantRank` 1, 2, 3… on the tasks of `importantTasks(data)` in the order of `ids`, through `rerank(…, 'importantRank')`, leaving each task's `rank` alone; if `ids` is not exactly those tasks' ids, each once, it throws `Error('Name each important task once.')` (#343 (Planner: drag starred tasks into their own order in Important)).
- **pure**: `data` is not changed; a new object is returned.

## Shape
```ts
import { rerank } from './order.ts'
import type { PlannerData } from './types.ts'
import { importantTasks, listTasks, splitDone } from './views.ts'
```

## Out of scope
Moving a task to another list; the arrows (`moveTask`).
