# exercise actions.ts

**File:** `src/exercise/actions.ts`
**Tests:** `tests/exercise-actions.test.ts`
**Depends on:** `src/exercise/types.ts`, `src/exercise/library.ts`, `src/exercise/plans.ts`, `src/exercise/planItems.ts`, `src/exercise/templates.ts`, `src/exercise/log.ts`, `src/exercise/draft.ts`, `src/exercise/transfer.ts`, `src/exercise/useExercise.ts`, `src/exercise/starter.ts`

## Purpose
The Exercise planner's actions, each one a call to `run` with a change from the data modules, so the page never
changes data itself.

## Interface
```ts
import type { Template } from './types.ts'
import type { ExerciseInput, TypeInput } from './library.ts'
import type { ItemInput } from './planItems.ts'
import type { LogInput } from './log.ts'
import type { PlanDraft } from './draft.ts'
import type { Change } from './useExercise.ts'

export interface ExerciseActions {
  addType(input: TypeInput): boolean
  deleteType(id: string): boolean
  addExercise(input: ExerciseInput): boolean
  updateExercise(id: string, input: ExerciseInput): boolean
  deleteExercise(id: string): boolean
  /** Gives the new plan's id, or null when a check failed. */
  addPlan(name: string): string | null
  renamePlan(id: string, name: string): boolean
  deletePlan(id: string): boolean
  /** Gives the copy's id, or null. */
  copyPlan(id: string): string | null
  setPlanActive(id: string, active: boolean): boolean
  addPlanItem(planId: string, input: ItemInput): boolean
  removePlanItem(planId: string, itemId: string): boolean
  /** Gives the new plan's id, or null. */
  applyTemplate(template: Template): string | null
  /** Saves a checked Gemini draft as a new plan. Gives its id, or null. */
  saveDraft(draft: PlanDraft): string | null
  /** Replaces a plan's items with a checked Gemini draft's. */
  adjustPlan(planId: string, draft: PlanDraft): boolean
  addLog(input: LogInput): boolean
  deleteLog(id: string): boolean
  /** Merges a backup file in. Gives the number of live exercises in the backup, or null when it is not a backup. */
  restore(text: string): number | null
}

export function exerciseActions(run: (change: Change, replaceUnreadable?: boolean) => boolean, makeId: () => string): ExerciseActions
```

## Rules
- **imports**: the file's imports are exactly these lines and no others; the data functions are imported under new names ending `Data`, so they never clash with the action names:
  ```ts
  import type { ExerciseData, Template } from './types.ts'
  import {
    addType as addTypeData, deleteType as deleteTypeData, addExercise as addExerciseData,
    updateExercise as updateExerciseData, deleteExercise as deleteExerciseData,
    type ExerciseInput, type TypeInput,
  } from './library.ts'
  import {
    addPlan as addPlanData, renamePlan as renamePlanData, deletePlan as deletePlanData,
    copyPlan as copyPlanData, setPlanActive as setPlanActiveData,
  } from './plans.ts'
  import {
    addPlanItem as addPlanItemData, removePlanItem as removePlanItemData, replacePlanItems as replacePlanItemsData,
    type ItemInput,
  } from './planItems.ts'
  import { applyTemplate as applyTemplateData } from './templates.ts'
  import { addLog as addLogData, deleteLog as deleteLogData, type LogInput } from './log.ts'
  import type { PlanDraft } from './draft.ts'
  import { mergeData, parseJson } from './transfer.ts'
  import type { Change } from './useExercise.ts'
  ```
- **new-ids**: `addType`, `addExercise`, `addPlan`, `copyPlan`, `applyTemplate`, `addPlanItem` and `addLog` each make one id with `makeId()` before calling `run`, and pass it as the data function's id (for `copyPlan` the new id is the last argument: `copyPlanData(d, id, now, newId)`). `addPlan`, `copyPlan` and `applyTemplate` give that id when `run` returns true, otherwise null; the others return what `run` returns.
- **save-draft**: `saveDraft(draft)` makes the plan's id with `makeId()` first, then runs `(d, now) => replacePlanItemsData(addPlanData(d, draft.name, now, id), id, draft.items, now, makeId)`, so the plan and its items are saved in one change. It gives the id when `run` returns true, otherwise null.
- **adjust**: `adjustPlan(planId, draft)` runs `(d, now) => replacePlanItemsData(d, planId, draft.items, now, makeId)` and returns what `run` returns. The plan keeps its name.
- **the-rest**: `deleteType`, `updateExercise`, `deleteExercise`, `renamePlan`, `deletePlan`, `setPlanActive`, `removePlanItem` and `deleteLog` each return what `run` returns, running the data function of the same name (imported as `…Data`) with the same arguments and `now`.
- **restore**: `restore` is written exactly as in the Shape. `parseJson` throws an `ExerciseError`, so a bad file shows its message and gives null. It gives the number of exercises in the backup that are not deleted when `run` returns true, otherwise null.
- **restore-wins**: the backup's records, stamped with `now`, are merged first with `mergeData(stamped, d)`, so everything in the backup comes back as it was, even a record deleted or changed here after the backup was taken.
- **restore-replaces**: `restore` runs with `run(change, true)`, so it can replace an exercise file that could not be read; every other action calls `run` with the change alone.

## Shape
```ts
restore(text) {
  let count = 0
  const ok = run((d, now) => {
    const backup = parseJson(text)
    count = backup.exercises.filter((e) => e.deleted !== true).length
    // The backup wins: every record in it is stamped with now and merged first, so it beats anything changed
    // or deleted here since the backup was taken (mergeData keeps the first list's record on a tie).
    const at = now.toISOString()
    const stamped: ExerciseData = {
      version: 1,
      types: backup.types.map((r) => ({ ...r, updatedAt: at })),
      exercises: backup.exercises.map((r) => ({ ...r, updatedAt: at })),
      plans: backup.plans.map((r) => ({ ...r, updatedAt: at })),
      logs: backup.logs.map((r) => ({ ...r, updatedAt: at })),
    }
    return mergeData(stamped, d)
  }, true)   // true: a restore may replace an exercise file that could not be read
  return ok ? count : null
},
```
Never wrap `run` in `try`: the change throws, and `run` catches it and shows the message.

## Out of scope
Showing messages (the hook does that), going to another page (the app does that).
