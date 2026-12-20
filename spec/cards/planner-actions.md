# planner actions.ts

**File:** `src/planner/actions.ts`
**Tests:** `tests/planner-actions.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/usePlanner.ts`, `src/planner/lists.ts`, `src/planner/tasks.ts`, `src/planner/steps.ts`, `src/planner/focus.ts`, `src/planner/views.ts`, `src/planner/dates.ts`, `src/planner/paste.ts`, `src/planner/transfer.ts`, `src/planner/taskOrder.ts`, `src/planner/layouts.ts`, `src/planner/bulk.ts`

## Purpose
Every button and form in the Planner screens calls one of these. Each action passes one change to `run`
(from the `usePlanner` hook), which applies it, shows any error message, and saves.

## Interface
```ts
import type { DateString, LayoutField, ListSort, Repeat } from './types.ts'
import type { Change } from './usePlanner.ts'
import type { TaskChanges } from './tasks.ts'
import type { PasteRow } from './paste.ts'
import type { BulkAction, BulkUndo } from './bulk.ts'

export type View = 'my-day' | 'important' | 'planned' | 'list'

export interface Actions {
  addTask(view: View, listId: string | null, title: string, repeat?: Repeat): boolean
  toggle(taskId: string): boolean
  important(taskId: string): boolean
  myDay(taskId: string): boolean
  remove(taskId: string): boolean
  save(taskId: string, changes: TaskChanges): boolean
  addStep(taskId: string, title: string): boolean
  toggleStep(taskId: string, stepId: string): boolean
  deleteStep(taskId: string, stepId: string): boolean
  addSteps(taskId: string, titles: string[]): boolean
  addList(name: string): boolean
  renameList(listId: string, name: string): boolean
  deleteList(listId: string): boolean
  addArea(name: string): boolean
  deleteArea(areaId: string): boolean
  renameArea(areaId: string, name: string): boolean
  orderAreas(ids: string[]): boolean
  listArea(listId: string, areaId: string | null): boolean
  addPlan(name: string, goal: string, start: DateString, end: DateString): boolean
  finishPlan(planId: string): boolean
  planDates(planId: string, start: DateString, end: DateString): boolean
  extras(on: boolean): boolean
  moveButtons(on: boolean): boolean
  areaArchived(areaId: string, on: boolean): boolean
  importRows(rows: PasteRow[]): boolean
  restore(backupText: string): boolean
  move(taskId: string, direction: 'up' | 'down'): boolean
  /** Saves a new order for a list's open tasks, as a drag leaves it. */
  order(listId: string, ids: string[]): boolean
  /** Saves a new order for the lists, as a drag in the side panel leaves it. */
  orderLists(ids: string[]): boolean
  moveStep(taskId: string, stepId: string, direction: 'up' | 'down'): boolean
  orderSteps(taskId: string, ids: string[]): boolean
  orderImportant(ids: string[]): boolean
  addLayout(name: string): boolean
  editLayout(layoutId: string, changes: { name?: string; fields?: LayoutField[] }): boolean
  deleteLayout(layoutId: string): boolean
  setListLayout(listId: string, layoutId: string | null): boolean
  /** Makes the approved bulk changes as one change, and gives `keep` what is needed to undo it. */
  bulk(actions: BulkAction[], keep: (undo: BulkUndo) => void): boolean
  undoBulk(undo: BulkUndo): boolean
  listSort(listId: string, sort: ListSort | null): boolean
  /** Each of these three changes every task named, as one change. */
  completeTasks(ids: string[]): boolean
  moveTasks(ids: string[], listId: string): boolean
  deleteTasks(ids: string[]): boolean
}

export function plannerActions(run: (change: Change, replaceUnreadable?: boolean) => boolean, newId: () => string): Actions
```

## Rules
- **types**: every method's parameter types are exactly as in the Interface: `save(taskId: string, changes: TaskChanges)` takes `TaskChanges` imported from `./tasks.ts`, never `Record` or `Partial<Record<…>>`, because the page passes the task details' `TaskChanges` straight through.
- **all-actions**: the returned object has every one of the 42 methods in the Interface, in the same order: `addTask`, `toggle`, `important`, `myDay`, `remove`, `save`, `addStep`, `toggleStep`, `deleteStep`, `addSteps`, `addList`, `renameList`, `deleteList`, `addArea`, `deleteArea`, `renameArea`, `orderAreas`, `listArea`, `addPlan`, `finishPlan`, `planDates`, `extras`, `moveButtons`, `areaArchived`, `importRows`, `restore`, `move`, `order`, `orderLists`, `moveStep`, `orderSteps`, `orderImportant`, `addLayout`, `editLayout`, `deleteLayout`, `setListLayout`, `bulk`, `undoBulk`, `listSort`, `completeTasks`, `moveTasks`, `deleteTasks`. Keep the `Actions` interface exactly as shown; do not drop a method, even one only the extras use (`addArea` and `deleteArea` are used by the Settings page).
- **one-run**: every action calls `run` exactly once, with a change function, and returns what `run` returns. Ids for new records come from `newId()`, called inside the change function.
- **add-task**: `addTask` adds to `listId` when the view is `'list'` and `listId` is not null; otherwise to the first live list (`liveLists(data)[0].id`). In `'my-day'` the task gets `{ due: todayString(now) }`, so it shows in My Day, which is the tasks due today (Planner: My Day shows every task due today, as a filter); in `'important'` `{ important: true }`; in `'planned'` `{ due: todayString(now) }`; in `'list'` nothing extra. When `repeat` is given and is not `'none'`, the task also gets `{ repeat }` (example: `addTask('list', 'shop', 'Bins', 'weekly')` adds a weekly task to `shop`); left out or `'none'`, it adds nothing for repeat.
- **task-actions**: `toggle` is `completeTask(d, taskId, newId(), now)`; `important` flips the task's `important` with `editTask`; `myDay` sets `myDay` to `todayString(now)`, or to null when it already is today; `remove` is `deleteTask`; `save` is `editTask(d, taskId, changes, now)`; `move` is `moveTask(d, taskId, direction, now)`; `order` is `orderTasks(d, listId, ids, now)`, imported with `import { orderTasks } from './taskOrder.ts'` (#341 (Planner: drag tasks into order, keeping the arrows)); `orderLists` is `orderLists(d, ids, now)` from `lists.ts` (#339 (Planner: drag lists into order)); `moveStep` is `moveStep(d, taskId, stepId, direction, now)` and `orderSteps` is `orderSteps(d, taskId, ids, now)`, both from `steps.ts` (#344 (Planner: reorder a task's steps)); `orderImportant` is `orderImportant(d, ids, now)` from `taskOrder.ts` (#343 (Planner: drag starred tasks into their own order in Important)). When the task is not found, `important` and `myDay` return the data unchanged.
- **step-actions**: `addStep`, `toggleStep` and `deleteStep` call the functions of the same name in `steps.ts`; `addSteps` adds each title in order with `addStep`, in one change.
- **list-actions**: `addList(d, name, newId(), now)`, `renameList`, `deleteList`, and `listArea` (which is `setListArea`).
- **layout-actions**: `addLayout` is `addLayout(d, name, newId())`, `editLayout` is `editLayout(d, layoutId, changes)`, `deleteLayout` is `deleteLayout(d, layoutId, now)` and `setListLayout` is `setListLayout(d, listId, layoutId, now)`, all from `layouts.ts` (Planner: named task screen layouts you can switch).
- **bulk-actions**: `bulk` runs one change: `const after = applyBulk(d, actions, newId, now)` (from `bulk.ts`), then `keep({ before: d, after })`, then returns `after`; when `applyBulk` throws, `keep` is not called and nothing changes. `undoBulk` is `undoBulk(undo, d, now)` (Planner: bulk changes by asking Gemini, approved before they run).
- **new-actions-edits**: `planDates` is new ("Allow focus plan dates to be edited"). Make exactly three edits to today's file and change nothing else: add `setPlanDates` to the import from `./focus.ts`; add the line `planDates(planId: string, start: DateString, end: DateString): boolean` to the `Actions` interface after `finishPlan(planId: string): boolean`; and after the `finishPlan(planId) { ... },` method add exactly
  ```ts
      planDates(planId, start, end) {
        return run((data, now) => setPlanDates(data, planId, start, end, now))
      },
  ```
  Leave every other method exactly as it is: in particular `addLayout` stays `return run((data) => addLayout(data, name, newId()))` and `editLayout` stays `return run((data) => editLayout(data, layoutId, changes))`, with no `now`.
- **extras-actions**: `addArea(d, name, newId(), now)`, `deleteArea`, `addPlan(d, name, goal, start, end, newId(), now)`, `finishPlan`, `extras` (which is `setExtras(d, on)`), `moveButtons` (which is `setMoveButtons(d, on)`) and `areaArchived` (which is `setAreaArchived(d, areaId, on, now)`). Both are imported from `./focus.ts` with `setExtras`.
- **import-actions**: `importRows` is `applyPaste(d, rows, newId, now)`; `restore` is `restoreData(d, parseJson(backupText), now)` (from `transfer.ts`), so everything in the backup comes back as it was, and a file that is not a backup shows the message `'This file is not a Planner backup.'`. `restore` alone calls `run(change, true)`, so a restored backup may replace a saved file that could not be read; every other action calls `run(change)` with one argument.
- **find-and-sort-edits** ("Planner: select several tasks in a list to complete, move or delete together"): `listSort` saves a list's sort; `completeTasks`, `moveTasks` and `deleteTasks` change several tasks in one change. Make exactly these 4 edits to the current file and change nothing else in it. The edits that other rules name are already in the file.
  Replace exactly
  ```tsx
import type { DateString, LayoutField, ListSort, Repeat } from './types.ts'
  ```
  with exactly
  ```tsx
import type { DateString, LayoutField, ListSort, Repeat } from './types.ts'
  ```
  Then replace exactly
  ```tsx
import { addList, deleteList, renameList, setListArea, orderLists } from './lists.ts'
  ```
  with exactly
  ```tsx
import { addList, deleteList, renameList, setListArea, setListSort, orderLists } from './lists.ts'
  ```
  Then replace exactly
  ```tsx
  undoBulk(undo: BulkUndo): boolean
}
  ```
  with exactly
  ```tsx
  undoBulk(undo: BulkUndo): boolean
  listSort(listId: string, sort: ListSort | null): boolean
  /** Each of these three changes every task named, as one change. */
  completeTasks(ids: string[]): boolean
  moveTasks(ids: string[], listId: string): boolean
  deleteTasks(ids: string[]): boolean
}
  ```
  Then replace exactly
  ```tsx
    undoBulk(undo) {
      return run((data, now) => undoBulk(undo, data, now))
    },
  ```
  with exactly
  ```tsx
    undoBulk(undo) {
      return run((data, now) => undoBulk(undo, data, now))
    },

    listSort(listId, sort) {
      return run((data, now) => setListSort(data, listId, sort, now))
    },

    completeTasks(ids) {
      return run((data, now) => data.tasks
        .filter((t) => ids.includes(t.id) && !t.done)
        .reduce((d, t) => completeTask(d, t.id, newId(), now), data))
    },

    moveTasks(ids, listId) {
      return run((data, now) => ids.reduce((d, id) => editTask(d, id, { listId }, now), data))
    },

    deleteTasks(ids) {
      return run((data, now) => ids.reduce((d, id) => deleteTask(d, id, now), data))
    },
  ```

## Shape
- `addTask` is exactly this. The list is chosen inside the change function, from its `data`:
```ts
    addTask(view, listId, title, repeat) {
      return run((data, now) => {
        const target = view === 'list' && listId !== null ? listId : liveLists(data)[0].id
        const extra: TaskChanges = {}
        switch (view) {
          case 'my-day':
            extra.due = todayString(now)
            break
          case 'important':
            extra.important = true
            break
          case 'planned':
            extra.due = todayString(now)
            break
        }
        if (repeat !== undefined && repeat !== 'none') extra.repeat = repeat
        return addTask(data, target, title, newId(), now, extra)
      })
    },
```
- A change that does not need the time takes only `data`, for example `extras(on) { return run((data) => setExtras(data, on)) }` and `restore(text) { return run((data, now) => restoreData(data, parseJson(text), now), true) }`. Never declare a `now` parameter you do not use.

## Out of scope
Saving, error messages (the hook does both), anything shown on screen.
