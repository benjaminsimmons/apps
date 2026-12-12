import { touch } from '../shared/records.ts'
import { ExerciseError } from './types.ts'
import type { ExerciseData, Plan } from './types.ts'

export const PLAN_NAME_BLANK = 'Give the plan a name.'
export const PLAN_NAME_LONG = 'Keep the plan name under 100 characters.'
export const NO_PLAN = 'That plan no longer exists.'

function findPlan(data: ExerciseData, id: string): Plan {
  const plan = data.plans.find(p => p.id === id && !p.deleted)
  if (!plan) {
    throw new ExerciseError(NO_PLAN)
  }
  return plan
}

export function addPlan(data: ExerciseData, name: string, now: Date, id: string): ExerciseData {
  const trimmedName = name.trim()
  if (trimmedName === '') {
    throw new ExerciseError(PLAN_NAME_BLANK)
  }
  if (trimmedName.length > 100) {
    throw new ExerciseError(PLAN_NAME_LONG)
  }
  
  const newPlan: Plan = {
    id,
    name: trimmedName,
    active: true,
    items: [],
    updatedAt: now.toISOString()
  }
  
  return {
    ...data,
    plans: [...data.plans, newPlan]
  }
}

export function renamePlan(data: ExerciseData, id: string, name: string, now: Date): ExerciseData {
  const plan = findPlan(data, id)
  const trimmedName = name.trim()
  if (trimmedName === '') {
    throw new ExerciseError(PLAN_NAME_BLANK)
  }
  if (trimmedName.length > 100) {
    throw new ExerciseError(PLAN_NAME_LONG)
  }
  
  const updatedPlan = {
    ...plan,
    name: trimmedName
  }
  
  return {
    ...data,
    plans: data.plans.map(p => p.id === id ? touch(updatedPlan, now) : p)
  }
}

export function deletePlan(data: ExerciseData, id: string, now: Date): ExerciseData {
  const plan = findPlan(data, id)
  
  const updatedPlan = {
    ...plan,
    deleted: true
  }
  
  return {
    ...data,
    plans: data.plans.map(p => p.id === id ? touch(updatedPlan, now) : p)
  }
}

export function copyPlan(data: ExerciseData, id: string, now: Date, newId: string): ExerciseData {
  const plan = findPlan(data, id)
  
  const items = plan.items.map((i) => ({
    ...i,
    target: { ...i.target }
  }))
  
  const copy: Plan = {
    id: newId,
    name: 'Copy of ' + plan.name,
    active: false,
    items,
    updatedAt: now.toISOString()
  }
  
  return {
    ...data,
    plans: [...data.plans, copy]
  }
}

export function setPlanActive(data: ExerciseData, id: string, active: boolean, now: Date): ExerciseData {
  const plan = findPlan(data, id)
  
  const updatedPlan = {
    ...plan,
    active
  }
  
  return {
    ...data,
    plans: data.plans.map(p => p.id === id ? touch(updatedPlan, now) : p)
  }
}
