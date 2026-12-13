import { touch } from '../shared/records.ts'
import { ExerciseError } from './types.ts'
import { NO_EXERCISE } from './library.ts'
import { NO_PLAN } from './plans.ts'
import type { Amounts, ExerciseData, Plan, Weekday } from './types.ts'

/** What the add-exercise form, or a checked Gemini draft, gives. */
export interface ItemInput {
  day: Weekday
  exerciseId: string
  sets: number
  target: Amounts
}

export const ITEM_SETS = 'Sets must be a whole number from 1 to 20.'
export const ITEM_TARGET = 'A target must be a number above 0.'
export const NO_ITEM = 'That exercise is no longer in the plan.'
export const PLAN_EMPTY = 'A plan needs at least one exercise.'

function findPlan(data: ExerciseData, id: string): Plan {
  const plan = data.plans.find(p => p.id === id && !p.deleted)
  if (!plan) {
    throw new ExerciseError(NO_PLAN)
  }
  return plan
}

export function checkItem(data: ExerciseData, input: ItemInput): ItemInput {
  // Check exercise exists and is not deleted
  const exercise = data.exercises.find(e => e.id === input.exerciseId && !e.deleted)
  if (!exercise) {
    throw new ExerciseError(NO_EXERCISE)
  }

  // Check sets
  if (!Number.isInteger(input.sets) || input.sets < 1 || input.sets > 20) {
    throw new ExerciseError(ITEM_SETS)
  }

  // Check target
  const type = data.types.find((t) => t.id === exercise.typeId && !t.deleted)
  const target: Amounts = {}
  for (const measure of type ? type.measures : []) {
    const v = input.target[measure]
    if (v === undefined) continue
    if (!(typeof v === 'number' && Number.isFinite(v) && v > 0)) throw new ExerciseError(ITEM_TARGET)
    target[measure] = v
  }

  return {
    day: input.day,
    exerciseId: input.exerciseId,
    sets: input.sets,
    target
  }
}

export function addPlanItem(data: ExerciseData, planId: string, input: ItemInput, now: Date, id: string): ExerciseData {
  const plan = findPlan(data, planId)
  const checked = checkItem(data, input)
  const newItem = { id, ...checked }
  const updatedItems = [...plan.items, newItem]
  const updatedPlan = touch({ ...plan, items: updatedItems }, now)
  
  return {
    ...data,
    plans: data.plans.map((p) => p.id === planId ? updatedPlan : p)
  }
}

export function removePlanItem(data: ExerciseData, planId: string, itemId: string, now: Date): ExerciseData {
  const plan = findPlan(data, planId)
  const itemIndex = plan.items.findIndex(i => i.id === itemId)
  if (itemIndex === -1) {
    throw new ExerciseError(NO_ITEM)
  }
  
  const updatedItems = plan.items.filter(i => i.id !== itemId)
  const updatedPlan = touch({ ...plan, items: updatedItems }, now)
  
  return {
    ...data,
    plans: data.plans.map((p) => p.id === planId ? updatedPlan : p)
  }
}

export function replacePlanItems(data: ExerciseData, planId: string, inputs: ItemInput[], now: Date, makeId: () => string): ExerciseData {
  if (inputs.length === 0) {
    throw new ExerciseError(PLAN_EMPTY)
  }
  
  const checkedInputs = inputs.map(input => checkItem(data, input))
  
  const plan = findPlan(data, planId)
  const updatedItems = checkedInputs.map(input => ({ id: makeId(), ...input }))
  const updatedPlan = touch({ ...plan, items: updatedItems }, now)
  
  return {
    ...data,
    plans: data.plans.map((p) => p.id === planId ? updatedPlan : p)
  }
}
