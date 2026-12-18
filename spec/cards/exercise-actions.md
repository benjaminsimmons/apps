# exercise actions.ts

**File:** `src/exercise/actions.ts`
**Tests:** `tests/exercise-actions.test.ts`
**Depends on:** `src/exercise/types.ts`, `src/exercise/library.ts`, `src/exercise/plans.ts`, `src/exercise/planItems.ts`, `src/exercise/templates.ts`, `src/exercise/log.ts`, `src/exercise/draft.ts`, `src/exercise/transfer.ts`, `src/exercise/useExercise.ts`, `src/exercise/starter.ts`, `src/shared/savedPages.ts`, `src/shared/answerUndo.ts`, `src/shared/records.ts`

## Purpose
The Exercise planner's actions, each one a call to `run` with a change from the data modules, so the page never
changes data itself.

## Interface
```ts
import type { ExerciseData, Template } from './types.ts'
import type { ExerciseInput, TypeInput } from './library.ts'
import type { ItemInput } from './planItems.ts'
import type { LogInput } from './log.ts'
import type { PlanDraft } from './draft.ts'
import type { Change } from './useExercise.ts'

/** What Undo needs after Gemini's changes were applied: the data just before and just after. */
export interface ExerciseAnswerUndo {
  before: ExerciseData
  after: ExerciseData
}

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
  /** Applies a file Gemini wrote, as `restore` does. Gives how many records changed and what Undo needs, or null when it is not an Exercise planner file. */
  applyAnswer(text: string): { count: number; undo: ExerciseAnswerUndo } | null
  /** Puts back what the applied file changed and deletes what it added. */
  undoAnswer(undo: ExerciseAnswerUndo): boolean
  /** Keeps a web page Gemini built, under a name. */
  savePage(name: string, html: string): boolean
  renamePage(id: string, name: string): boolean
  deletePage(id: string): boolean
}

export function exerciseActions(run: (change: Change, replaceUnreadable?: boolean) => boolean, makeId: () => string): ExerciseActions
```

## Rules
- **imports**: the file's imports are exactly these lines and no others; the data functions are imported under new names ending `Data`, so they never clash with the action names:
  ```ts
  import { ExerciseError, type ExerciseData, type Template } from './types.ts'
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
  import type { Rec } from '../shared/records.ts'
  import { addPage as addPageData, renamePage as renamePageData, deletePage as deletePageData, type SavedPage } from '../shared/savedPages.ts'
  import { changedCount, putBack } from '../shared/answerUndo.ts'
  ```
- **new-ids**: `addType`, `addExercise`, `addPlan`, `copyPlan`, `applyTemplate`, `addPlanItem` and `addLog` each make one id with `makeId()` before calling `run`, and pass it as the data function's id (for `copyPlan` the new id is the last argument: `copyPlanData(d, id, now, newId)`). `addPlan`, `copyPlan` and `applyTemplate` give that id when `run` returns true, otherwise null; the others return what `run` returns.
- **save-draft**: `saveDraft(draft)` makes the plan's id with `makeId()` first, then runs `(d, now) => replacePlanItemsData(addPlanData(d, draft.name, now, id), id, draft.items, now, makeId)`, so the plan and its items are saved in one change. It gives the id when `run` returns true, otherwise null.
- **adjust**: `adjustPlan(planId, draft)` runs `(d, now) => replacePlanItemsData(d, planId, draft.items, now, makeId)` and returns what `run` returns. The plan keeps its name.
- **the-rest**: `deleteType`, `updateExercise`, `deleteExercise`, `renamePlan`, `deletePlan`, `setPlanActive`, `removePlanItem` and `deleteLog` each return what `run` returns, running the data function of the same name (imported as `…Data`) with the same arguments and `now`.
- **restore**: `restore` is written exactly as in the Shape. `parseJson` throws an `ExerciseError`, so a bad file shows its message and gives null. It gives the number of exercises in the backup that are not deleted when `run` returns true, otherwise null.
- **restore-wins**: the backup's records, stamped with `now`, are merged first with `mergeData(stamped, d)`, so everything in the backup comes back as it was, even a record deleted or changed here after the backup was taken.
- **apply-answer**: `applyAnswer` and `undoAnswer` are written exactly as in the Shape. Like `restore`, Gemini's file wins: its records are stamped with `now` and merged first. `count` is the sum of `changedCount(before, after)` over types, exercises, plans and logs. `undoAnswer` runs `putBack` on each of those lists, so what changed goes back and what was added is deleted. Saved pages are never touched.
- **pages**: `savePage`, `renamePage` and `deletePage` are written exactly as in the Shape: each sets `pages` to the result of the data function from `../shared/savedPages.ts`, run inside `pagesChange`, which rethrows its error as an `ExerciseError` so `run` shows the message and gives false. `savePage` makes the page's id with `makeId()` before calling `run`.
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
and
```ts
applyAnswer(text) {
  let result: { count: number; undo: ExerciseAnswerUndo } | null = null
  const ok = run((d, now) => {
    const file = parseJson(text)
    const at = now.toISOString()
    const stamped: ExerciseData = {
      version: 1,
      types: stampAll(file.types, at),
      exercises: stampAll(file.exercises, at),
      plans: stampAll(file.plans, at),
      logs: stampAll(file.logs, at),
    }
    const after = mergeData(stamped, d)
    const count = changedCount(d.types, after.types) + changedCount(d.exercises, after.exercises)
      + changedCount(d.plans, after.plans) + changedCount(d.logs, after.logs)
    result = { count, undo: { before: d, after } }
    return after
  })
  return ok ? result : null
},
undoAnswer(undo) {
  return run((d, now) => {
    const at = now.toISOString()
    const { before, after } = undo
    return {
      ...d,
      types: putBack(before.types, after.types, d.types, at),
      exercises: putBack(before.exercises, after.exercises, d.exercises, at),
      plans: putBack(before.plans, after.plans, d.plans, at),
      logs: putBack(before.logs, after.logs, d.logs, at),
    }
  })
},
savePage(name, html) {
  const id = makeId()
  return run((d, now) => ({ ...d, pages: pagesChange(() => addPageData(d.pages, name, html, now, id)) }))
},
renamePage(id, name) {
  return run((d, now) => ({ ...d, pages: pagesChange(() => renamePageData(d.pages, id, name, now)) }))
},
deletePage(id) {
  return run((d, now) => ({ ...d, pages: pagesChange(() => deletePageData(d.pages, id, now)) }))
},
```
with, above `export function exerciseActions`:
```ts
/** Runs a change to the saved pages, turning its error into one the app shows. */
function pagesChange(change: () => SavedPage[]): SavedPage[] {
  try {
    return change()
  } catch (e) {
    throw new ExerciseError(e instanceof Error ? e.message : String(e))
  }
}
const stampAll = <T extends Rec>(list: T[], at: string): T[] => list.map((r) => ({ ...r, updatedAt: at }))
```
Never wrap `run` in `try`: the change throws, and `run` catches it and shows the message. Only `pagesChange` catches, to rethrow as an `ExerciseError`.

## Out of scope
Showing messages (the hook does that), going to another page (the app does that), the Apply and Undo buttons and the saved pages list (`../shared/AskAiPanel.tsx`).
