# planner bulkApply.ts

**File:** `src/planner/bulkApply.ts`
**Tests:** `tests/planner-bulkApply.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/bulkTypes.ts`, `src/planner/lists.ts`, `src/planner/tasks.ts`, `src/planner/steps.ts`, `src/shared/records.ts`

## Purpose
Makes the ticked bulk changes, and undoes them.

## Interface
```ts
export function applyBulk(data: PlannerData, actions: BulkAction[], newId: () => string, now: Date): PlannerData
export function undoBulk(undo: BulkUndo, current: PlannerData, now: Date): PlannerData
```

## Rules
- **apply**: `applyBulk` makes the changes in order, each with the function that already makes it, and returns the data after the last: `addTask(d, list, title, newId(), now, due ? { due } : undefined)`; `editTask(d, task, { only the keys given among title, due, important }, now)`; `moveTask` is `editTask(d, task, { listId: list }, now)`; `deleteTask(d, task, now)`; `addList(d, name, newId(), now)`; `renameList`; `deleteList(d, list, now)`; `orderLists(d, lists, now)`. `mergeLists` first moves each live task of `from` into `into` with `editTask`, then deletes `from`. `mergeTasks` adds, to the `into` task, for each other task in order: a step with its title (`addStep(d, into, title, newId(), now)`), then a step for each of its steps' titles; for each other task whose notes are not blank, the `into` task's notes become `notes + '\n\n' + title + ': ' + its notes` (or just `title + ': ' + its notes` when the `into` notes are blank), saved with `editTask`; then it deletes each other task. When any change throws (a list name already taken, say), the error goes up and no change is made: the caller's data is untouched.
- **undo**: `undoBulk(undo, current, now)` puts back, in `current`, every list and every task that differs between `undo.before` and `undo.after` (compared with `JSON.stringify`) or that is in `after` only. A record that was in `before` comes back as it was there, with `updatedAt: now.toISOString()` (replacing the one in `current`, or added at the end when `current` no longer has it). A record that is in `after` only (one the bulk change added) gets `deleted: true` and `updatedAt: now.toISOString()` in `current`. Everything else in `current` stays exactly as it is, so changes made since, here or on another device, are kept. The stamped time makes the undo win when copies are merged.
- **never-mutates**: no function changes its input.

## Out of scope
Saving.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { PlannerData } from './types.ts'
import type { BulkAction, BulkUndo } from './bulkTypes.ts'
import { addList, deleteList, orderLists, renameList } from './lists.ts'
import { addTask, deleteTask, editTask, type TaskChanges } from './tasks.ts'
import { addStep } from './steps.ts'
import { live } from '../shared/records.ts'

export function applyBulk(data: PlannerData, actions: BulkAction[], newId: () => string, now: Date): PlannerData {
  let d = data

  for (const a of actions) {
    switch (a.kind) {
      case 'addTask': {
        d = addTask(d, a.list, a.title, newId(), now, a.due ? { due: a.due } : undefined)
        break
      }

      case 'editTask': {
        const changes: TaskChanges = {}
        if (a.title !== undefined) changes.title = a.title
        if (a.due !== undefined) changes.due = a.due
        if (a.important !== undefined) changes.important = a.important
        d = editTask(d, a.task, changes, now)
        break
      }

      case 'moveTask': {
        d = editTask(d, a.task, { listId: a.list }, now)
        break
      }

      case 'deleteTask': {
        d = deleteTask(d, a.task, now)
        break
      }

      case 'addList': {
        d = addList(d, a.name, newId(), now)
        break
      }

      case 'renameList': {
        d = renameList(d, a.list, a.name, now)
        break
      }

      case 'deleteList': {
        d = deleteList(d, a.list, now)
        break
      }

      case 'mergeLists': {
        // Move tasks first
        const tasksToMove = live(d.tasks).filter((t) => t.listId === a.from && !t.deleted)
        for (const task of tasksToMove) {
          d = editTask(d, task.id, { listId: a.into }, now)
        }
        // Then delete the from list
        d = deleteList(d, a.from, now)
        break
      }

      case 'mergeTasks': {
        const intoTask = d.tasks.find((t) => t.id === a.into && !t.deleted)
        if (!intoTask) break

        let notes = intoTask.notes

        // Process tasks in order to maintain correct step order
        for (const id of a.tasks) {
          const t = d.tasks.find((x) => x.id === id)!
          d = addStep(d, a.into, t.title, newId(), now)
          for (const st of t.steps) d = addStep(d, a.into, st.title, newId(), now)

          // Add notes
          if (t.notes) {
            if (notes) {
              notes += '\n\n' + t.title + ': ' + t.notes
            } else {
              notes = t.title + ': ' + t.notes
            }
          }
        }

        // Update the into task's notes
        d = editTask(d, a.into, { notes }, now)

        // Delete merged tasks
        for (const id of a.tasks) {
          if (id === a.into) continue
          d = deleteTask(d, id, now)
        }
        break
      }

      case 'orderLists': {
        d = orderLists(d, a.lists, now)
        break
      }
    }
  }

  return d
}

function putBack<T extends { id: string; updatedAt: string; deleted?: boolean }>(before: T[], after: T[], current: T[], stamp: string): T[] {
  const was = new Map(before.map((r) => [r.id, r]))
  const out = [...current]
  for (const a of after) {
    const b = was.get(a.id)
    if (b && JSON.stringify(b) === JSON.stringify(a)) continue
    const back: T = b ? { ...b, updatedAt: stamp } : { ...(current.find((r) => r.id === a.id) ?? a), deleted: true, updatedAt: stamp }
    const i = out.findIndex((r) => r.id === a.id)
    if (i >= 0) out[i] = back
    else out.push(back)
  }
  return out
}

export function undoBulk(undo: BulkUndo, current: PlannerData, now: Date): PlannerData {
  const stamp = now.toISOString()
  return {
    ...current,
    lists: putBack(undo.before.lists, undo.after.lists, current.lists, stamp),
    tasks: putBack(undo.before.tasks, undo.after.tasks, current.tasks, stamp)
  }
}
```
