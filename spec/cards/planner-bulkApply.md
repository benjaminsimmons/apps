# planner bulkApply.ts

**File:** `src/planner/bulkApply.ts`
**Tests:** `tests/planner-bulkApply.test.ts`, `tests/planner-customValues.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/bulkTypes.ts`, `src/planner/lists.ts`, `src/planner/tasks.ts`, `src/planner/steps.ts`, `src/shared/records.ts`, `src/planner/customFields.ts`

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
- **merge-custom**: merging tasks gives the task kept the custom values it does not have from the others.

## Out of scope
Saving.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
        let notes = intoTask.notes

=======
        let notes = intoTask.notes
        let custom = intoTask.custom

>>>>>>> REPLACE
<<<<<<< SEARCH
          for (const st of t.steps) d = addStep(d, a.into, st.title, newId(), now)

=======
          for (const st of t.steps) d = addStep(d, a.into, st.title, newId(), now)

          // The merged task's custom values fill in the ones this task does not have.
          if (t.custom) custom = { ...t.custom, ...custom }

>>>>>>> REPLACE
<<<<<<< SEARCH
        d = editTask(d, a.into, { notes }, now)

=======
        d = editTask(d, a.into, { notes }, now)
        if (custom) d = { ...d, tasks: d.tasks.map((t) => (t.id === a.into ? { ...t, custom } : t)) }

>>>>>>> REPLACE
```
