# planner bulkApply.ts

**File:** `src/planner/bulkApply.ts`
**Tests:** `tests/planner-bulkApply.test.ts`, `tests/planner-customValues.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/bulkTypes.ts`, `src/planner/lists.ts`, `src/planner/tasks.ts`, `src/planner/steps.ts`, `src/shared/records.ts`, `src/planner/customFields.ts`, `src/planner/bulkTaskFields.ts`, `src/planner/proposals.ts`

## Purpose
Makes the ticked bulk changes, and undoes them.

## Interface
```ts
export function applyBulk(data: PlannerData, actions: BulkAction[], newId: () => string, now: Date): PlannerData
export function undoBulk(undo: BulkUndo, current: PlannerData, now: Date): PlannerData
```

## Rules
- **apply**: `applyBulk` makes the changes in order, each with the function that already makes it, and returns the data after the last: `addTask(d, list, title, newId(), now, due ? { due } : undefined)`; `editTask(d, task, { only the keys given among title, due, important }, now)`; `moveTask` is `editTask(d, task, { listId: list }, now)`; `deleteTask(d, task, now)`; `addList(d, name, newId(), now)`; `renameList`; `deleteList(d, list, now)`; `orderLists(d, lists, now)`. `mergeLists` first moves each live task of `from` into `into` with `editTask`, then deletes `from`. `mergeTasks` adds, to the `into` task, for each other task in order: a step with its title (`addStep(d, into, title, newId(), now)`), then a step for each of its steps' titles; for each other task whose notes are not blank, the `into` task's notes become `notes + '\n\n' + title + ': ' + its notes` (or just `title + ': ' + its notes` when the `into` notes are blank), saved with `editTask`; then it deletes each other task. When any change throws (a list name already taken, say), the error goes up and no change is made: the caller's data is untouched.
- **all-fields**: `editTask` is `applyTaskFields(d, a.task, a, newId, now)`, so every task field is set and done or not done uses `completeTask`; `setListArea` is `setListArea(d, a.list, a.area, now)`.
- **undo**: `undoBulk(undo, current, now)` puts back, in `current`, every list and every task that differs between `undo.before` and `undo.after` (compared with `JSON.stringify`) or that is in `after` only. A record that was in `before` comes back as it was there, with `updatedAt: now.toISOString()` (replacing the one in `current`, or added at the end when `current` no longer has it). A record that is in `after` only (one the bulk change added) gets `deleted: true` and `updatedAt: now.toISOString()` in `current`. Everything else in `current` stays exactly as it is, so changes made since, here or on another device, are kept. The stamped time makes the undo win when copies are merged.
- **never-mutates**: no function changes its input.
- **merge-custom**: merging tasks gives the task kept the custom values it does not have from the others.
- **propose** ("Allow Gemini to alter settings"): a `propose` action calls `addProposal(d, a.change, a.why, newId(), now, 'gemini')`, so nothing but the proposals list changes. `undoBulk` also puts back `proposals`, only when `undo.after.proposals` is defined, so a file without any stays without.

## Out of scope
Saving.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { live } from '../shared/records.ts'

=======
import { live } from '../shared/records.ts'
import { addProposal } from './proposals.ts'

>>>>>>> REPLACE
<<<<<<< SEARCH
      }
    }
=======
      }

      case 'propose': {
        d = addProposal(d, a.change, a.why, newId(), now, 'gemini')
        break
      }
    }
>>>>>>> REPLACE
<<<<<<< SEARCH
    tasks: putBack(undo.before.tasks, undo.after.tasks, current.tasks, stamp)
=======
    tasks: putBack(undo.before.tasks, undo.after.tasks, current.tasks, stamp),
    ...(undo.after.proposals !== undefined && { proposals: putBack(undo.before.proposals ?? [], undo.after.proposals, current.proposals ?? [], stamp) }),
>>>>>>> REPLACE
```
