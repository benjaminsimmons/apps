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

export function exerciseActions(run: (change: Change, replaceUnreadable?: boolean) => boolean, makeId: () => string): ExerciseActions {
  return {
    addType(input: TypeInput): boolean {
      const id = makeId()
      return run((d, now) => addTypeData(d, input, now, id))
    },
    
    deleteType(id: string): boolean {
      return run((d, now) => deleteTypeData(d, id, now))
    },
    
    addExercise(input: ExerciseInput): boolean {
      const id = makeId()
      return run((d, now) => addExerciseData(d, input, now, id))
    },
    
    updateExercise(id: string, input: ExerciseInput): boolean {
      return run((d, now) => updateExerciseData(d, id, input, now))
    },
    
    deleteExercise(id: string): boolean {
      return run((d, now) => deleteExerciseData(d, id, now))
    },
    
    /** Gives the new plan's id, or null when a check failed. */
    addPlan(name: string): string | null {
      const id = makeId()
      const ok = run((d, now) => addPlanData(d, name, now, id))
      return ok ? id : null
    },
    
    renamePlan(id: string, name: string): boolean {
      return run((d, now) => renamePlanData(d, id, name, now))
    },
    
    deletePlan(id: string): boolean {
      return run((d, now) => deletePlanData(d, id, now))
    },
    
    /** Gives the copy's id, or null. */
    copyPlan(id: string): string | null {
      const newId = makeId()
      const ok = run((d, now) => copyPlanData(d, id, now, newId))
      return ok ? newId : null
    },
    
    setPlanActive(id: string, active: boolean): boolean {
      return run((d, now) => setPlanActiveData(d, id, active, now))
    },
    
    addPlanItem(planId: string, input: ItemInput): boolean {
      const id = makeId()
      return run((d, now) => addPlanItemData(d, planId, input, now, id))
    },
    
    removePlanItem(planId: string, itemId: string): boolean {
      return run((d, now) => removePlanItemData(d, planId, itemId, now))
    },
    
    /** Gives the new plan's id, or null. */
    applyTemplate(template: Template): string | null {
      const id = makeId()
      const ok = run((d, now) => applyTemplateData(d, template, now, id))
      return ok ? id : null
    },
    
    /** Saves a checked Gemini draft as a new plan. Gives its id, or null. */
    saveDraft(draft: PlanDraft): string | null {
      const id = makeId()
      const ok = run((d, now) => replacePlanItemsData(addPlanData(d, draft.name, now, id), id, draft.items, now, makeId))
      return ok ? id : null
    },
    
    /** Replaces a plan's items with a checked Gemini draft's. */
    adjustPlan(planId: string, draft: PlanDraft): boolean {
      return run((d, now) => replacePlanItemsData(d, planId, draft.items, now, makeId))
    },
    
    addLog(input: LogInput): boolean {
      const id = makeId()
      return run((d, now) => addLogData(d, input, now, id))
    },
    
    deleteLog(id: string): boolean {
      return run((d, now) => deleteLogData(d, id, now))
    },
    
    /** Merges a backup file in. Gives the number of live exercises in the backup, or null when it is not a backup. */
    restore(text: string): number | null {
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
  }
}
