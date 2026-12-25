import { checkTitle } from './tasks.ts'
import type { PlannerData } from './types.ts'
import { PlannerError } from './lists.ts'

export const MAX_STEPS = 50

export function addStep(data: PlannerData, taskId: string, title: string, stepId: string, now: Date): PlannerData {
  const task = data.tasks.find((t) => t.id === taskId && !t.deleted)
  if (!task) return data
  
  if (task.steps.length >= MAX_STEPS) {
    throw new PlannerError('A task can have at most 50 steps.')
  }
  
  const checkedTitle = checkTitle(title)
  const newStep = { id: stepId, title: checkedTitle, done: false }
  const updatedSteps = [...task.steps, newStep]
  const updatedTask = { ...task, steps: updatedSteps, updatedAt: now.toISOString() }
  
  return {
    ...data,
    tasks: data.tasks.map((t) => (t.id === taskId ? updatedTask : t))
  }
}

export function toggleStep(data: PlannerData, taskId: string, stepId: string, now: Date): PlannerData {
  const task = data.tasks.find((t) => t.id === taskId && !t.deleted)
  if (!task) return data
  
  const stepIndex = task.steps.findIndex((s) => s.id === stepId)
  if (stepIndex === -1) return data
  
  const updatedSteps = [...task.steps]
  updatedSteps[stepIndex] = { ...updatedSteps[stepIndex], done: !updatedSteps[stepIndex].done }
  const updatedTask = { ...task, steps: updatedSteps, updatedAt: now.toISOString() }
  
  return {
    ...data,
    tasks: data.tasks.map((t) => (t.id === taskId ? updatedTask : t))
  }
}

export function deleteStep(data: PlannerData, taskId: string, stepId: string, now: Date): PlannerData {
  const task = data.tasks.find((t) => t.id === taskId && !t.deleted)
  if (!task) return data
  
  const stepIndex = task.steps.findIndex((s) => s.id === stepId)
  if (stepIndex === -1) return data
  
  const updatedSteps = [...task.steps]
  updatedSteps.splice(stepIndex, 1)
  const updatedTask = { ...task, steps: updatedSteps, updatedAt: now.toISOString() }
  
  return {
    ...data,
    tasks: data.tasks.map((t) => (t.id === taskId ? updatedTask : t))
  }
}

export function moveStep(data: PlannerData, taskId: string, stepId: string, direction: 'up' | 'down', now: Date): PlannerData {
  const task = data.tasks.find((t) => t.id === taskId && !t.deleted)
  if (!task) return data
  
  const stepIndex = task.steps.findIndex((s) => s.id === stepId)
  if (stepIndex === -1) return data
  
  let toIndex
  if (direction === 'up') {
    toIndex = stepIndex - 1
  } else {
    toIndex = stepIndex + 1
  }
  
  if (toIndex < 0 || toIndex >= task.steps.length) return data
  
  const updatedSteps = [...task.steps]
  ;[updatedSteps[stepIndex], updatedSteps[toIndex]] = [updatedSteps[toIndex], updatedSteps[stepIndex]]
  const updatedTask = { ...task, steps: updatedSteps, updatedAt: now.toISOString() }
  
  return {
    ...data,
    tasks: data.tasks.map((t) => (t.id === taskId ? updatedTask : t))
  }
}

export function orderSteps(data: PlannerData, taskId: string, ids: string[], now: Date): PlannerData {
  const task = data.tasks.find((t) => t.id === taskId && !t.deleted)
  if (!task) return data
  
  const stepIds = task.steps.map((s) => s.id)
  if (stepIds.length !== ids.length) throw new PlannerError('Name each step once.')
  
  const idSet = new Set(stepIds)
  for (const id of ids) {
    if (!idSet.has(id)) throw new PlannerError('Name each step once.')
  }
  
  // Check for duplicates in ids
  const idsSet = new Set(ids)
  if (idsSet.size !== ids.length) throw new PlannerError('Name each step once.')
  
  const stepsMap = new Map(task.steps.map((s) => [s.id, s]))
  const updatedSteps = ids.flatMap((id) => { const s = stepsMap.get(id); return s === undefined ? [] : [s] })
  const updatedTask = { ...task, steps: updatedSteps, updatedAt: now.toISOString() }
  
  return {
    ...data,
    tasks: data.tasks.map((t) => (t.id === taskId ? updatedTask : t))
  }
}
