import { checkTitle } from './tasks.ts'
import type { PlannerData } from './types.ts'

export const MAX_STEPS = 50

export function addStep(data: PlannerData, taskId: string, title: string, stepId: string, now: Date): PlannerData {
  const task = data.tasks.find((t) => t.id === taskId && !t.deleted)
  if (!task) return data
  
  if (task.steps.length >= MAX_STEPS) {
    throw new Error('A task can have at most 50 steps.')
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
