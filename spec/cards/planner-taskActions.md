# planner taskActions.ts

**File:** `src/planner/taskActions.ts`
**Tests:** `tests/planner-taskActions.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/usePlanner.ts`, `src/planner/tasks.ts`, `src/planner/steps.ts`, `src/planner/taskOrder.ts`, `src/planner/views.ts`, `src/shared/dates.ts`

## Purpose
The actions on tasks and their steps, for Planner's pages.

## Interface
```ts
export type View = 'my-day' | 'important' | 'planned' | 'list'
export interface TaskActions {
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
  move(taskId: string, direction: 'up' | 'down'): boolean
  /** Saves a new order for a list's open tasks, as a drag leaves it. */
  order(listId: string, ids: string[]): boolean
  moveStep(taskId: string, stepId: string, direction: 'up' | 'down'): boolean
  orderSteps(taskId: string, ids: string[]): boolean
  orderImportant(ids: string[]): boolean
  /** Each of these three changes every task named, as one change. */
  completeTasks(ids: string[]): boolean
  moveTasks(ids: string[], listId: string): boolean
  deleteTasks(ids: string[]): boolean
}
export function taskActions(run: (change: Change, replaceUnreadable?: boolean) => boolean, newId: () => string): TaskActions
```

## Rules
- **one-run**: every action calls `run` exactly once, with a change function, and returns what `run` returns. Ids for new records come from `newId()`, called inside the change function.
- **add-task**: `addTask` adds to `listId` when the view is `'list'` and `listId` is not null; otherwise to the first live list (`liveLists(data)[0].id`). In `'my-day'` the task gets `{ due: todayString(now) }`, so it shows in My Day, which is the tasks due today (Planner: My Day shows every task due today, as a filter); in `'important'` `{ important: true }`; in `'planned'` `{ due: todayString(now) }`; in `'list'` nothing extra. When `repeat` is given and is not `'none'`, the task also gets `{ repeat }` (example: `addTask('list', 'shop', 'Bins', 'weekly')` adds a weekly task to `shop`); left out or `'none'`, it adds nothing for repeat.
- **task-actions**: `toggle` is `completeTask(d, taskId, newId(), now)`; `important` flips the task's `important` with `editTask`; `myDay` sets `myDay` to `todayString(now)`, or to null when it already is today; `remove` is `deleteTask`; `save` is `editTask(d, taskId, changes, now)`; `move` is `moveTask(d, taskId, direction, now)`; `order` is `orderTasks(d, listId, ids, now)`, imported with `import { orderTasks } from './taskOrder.ts'` (#341 (Planner: drag tasks into order, keeping the arrows)); `orderLists` is `orderLists(d, ids, now)` from `lists.ts` (#339 (Planner: drag lists into order)); `moveStep` is `moveStep(d, taskId, stepId, direction, now)` and `orderSteps` is `orderSteps(d, taskId, ids, now)`, both from `steps.ts` (#344 (Planner: reorder a task's steps)); `orderImportant` is `orderImportant(d, ids, now)` from `taskOrder.ts` (#343 (Planner: drag starred tasks into their own order in Important)). When the task is not found, `important` and `myDay` return the data unchanged.
- **step-actions**: `addStep`, `toggleStep` and `deleteStep` call the functions of the same name in `steps.ts`; `addSteps` adds each title in order with `addStep`, in one change.
- **several**: `completeTasks` completes the named tasks that are not done, `moveTasks` moves and `deleteTasks` deletes every task named, each as one change.

## Out of scope
Lists, areas, plans and whole-data actions, each in its own file.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { Repeat } from './types.ts'
import type { Change } from './usePlanner.ts'
import { addTask, completeTask, deleteTask, editTask, moveTask, type TaskChanges } from './tasks.ts'
import { addStep, deleteStep, toggleStep, moveStep, orderSteps } from './steps.ts'
import { orderTasks, orderImportant } from './taskOrder.ts'
import { liveLists } from './views.ts'
import { todayString } from '../shared/dates.ts'

export type View = 'my-day' | 'important' | 'planned' | 'list'

export interface TaskActions {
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
  move(taskId: string, direction: 'up' | 'down'): boolean
  /** Saves a new order for a list's open tasks, as a drag leaves it. */
  order(listId: string, ids: string[]): boolean
  moveStep(taskId: string, stepId: string, direction: 'up' | 'down'): boolean
  orderSteps(taskId: string, ids: string[]): boolean
  orderImportant(ids: string[]): boolean
  /** Each of these three changes every task named, as one change. */
  completeTasks(ids: string[]): boolean
  moveTasks(ids: string[], listId: string): boolean
  deleteTasks(ids: string[]): boolean
}

/** The actions on tasks and their steps. Each runs one change and says whether it was made. */
export function taskActions(run: (change: Change, replaceUnreadable?: boolean) => boolean, newId: () => string): TaskActions {
  return {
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

    toggle(taskId) {
      return run((data, now) => completeTask(data, taskId, newId(), now))
    },

    important(taskId) {
      return run((data, now) => {
        const task = data.tasks.find(t => t.id === taskId && !t.deleted)
        if (!task) return data
        return editTask(data, taskId, { important: !task.important }, now)
      })
    },

    myDay(taskId) {
      return run((data, now) => {
        const task = data.tasks.find(t => t.id === taskId && !t.deleted)
        if (!task) return data
        const today = todayString(now)
        return editTask(data, taskId, { myDay: task.myDay === today ? null : today }, now)
      })
    },

    remove(taskId) {
      return run((data, now) => deleteTask(data, taskId, now))
    },

    save(taskId, changes) {
      return run((data, now) => editTask(data, taskId, changes, now))
    },

    addStep(taskId, title) {
      return run((data, now) => addStep(data, taskId, title, newId(), now))
    },

    toggleStep(taskId, stepId) {
      return run((data, now) => toggleStep(data, taskId, stepId, now))
    },

    deleteStep(taskId, stepId) {
      return run((data, now) => deleteStep(data, taskId, stepId, now))
    },

    addSteps(taskId, titles) {
      return run((data, now) => {
        let result = data
        for (const title of titles) {
          result = addStep(result, taskId, title, newId(), now)
        }
        return result
      })
    },

    move(taskId, direction) {
      return run((data, now) => moveTask(data, taskId, direction, now))
    },

    order(listId, ids) {
      return run((data, now) => orderTasks(data, listId, ids, now))
    },

    moveStep(taskId, stepId, direction) {
      return run((data, now) => moveStep(data, taskId, stepId, direction, now))
    },

    orderSteps(taskId, ids) {
      return run((data, now) => orderSteps(data, taskId, ids, now))
    },

    orderImportant(ids) {
      return run((data, now) => orderImportant(data, ids, now))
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
  }
}
```
