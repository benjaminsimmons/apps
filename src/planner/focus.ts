import type { DateString, FocusPlan, PlannerData } from './types.ts'
import { checkName } from './lists.ts'
import { isValidDate } from './dates.ts'
import { touch } from '../shared/records.ts'

export const MAX_GOAL = 300

export function setExtras(data: PlannerData, on: boolean): PlannerData {
  return {
    ...data,
    settings: {
      ...data.settings,
      extras: on
    }
  }
}

export function addArea(data: PlannerData, name: string, id: string, now: Date): PlannerData {
  const takenNames = data.areas
    .filter(area => !area.deleted)
    .map(area => area.name)
  
  const checkedName = checkName(name, 'area', takenNames)
  
  const newArea = {
    id,
    name: checkedName,
    updatedAt: now.toISOString()
  }
  
  return {
    ...data,
    areas: [...data.areas, newArea]
  }
}

export function deleteArea(data: PlannerData, areaId: string, now: Date): PlannerData {
  const areaIndex = data.areas.findIndex(area => area.id === areaId && !area.deleted)
  if (areaIndex === -1) {
    return data
  }
  
  const updatedAreas = [...data.areas]
  updatedAreas[areaIndex] = touch({ ...updatedAreas[areaIndex], deleted: true }, now)
  
  // Update lists that had this area
  const updatedLists = data.lists.map(list => {
    if (list.areaId === areaId) {
      return touch({ ...list, areaId: null }, now)
    }
    return list
  })
  
  return {
    ...data,
    areas: updatedAreas,
    lists: updatedLists
  }
}

export function addPlan(data: PlannerData, name: string, goal: string, start: DateString, end: DateString, id: string, now: Date): PlannerData {
  const takenNames = data.plans
    .filter(plan => !plan.deleted)
    .map(plan => plan.name)
  
  const checkedName = checkName(name, 'Focus plan', takenNames)
  
  const trimmedGoal = goal.trim()
  if (trimmedGoal.length > MAX_GOAL) {
    throw new Error('Goals can be at most 300 characters.')
  }
  
  if (!isValidDate(start) || !isValidDate(end)) {
    throw new Error('Choose real start and end dates.')
  }
  
  if (end < start) {
    throw new Error('The end date must be on or after the start date.')
  }
  
  const newPlan: FocusPlan = {
    id,
    name: checkedName,
    goal: trimmedGoal,
    start,
    end,
    finished: false,
    updatedAt: now.toISOString()
  }
  
  return {
    ...data,
    plans: [...data.plans, newPlan]
  }
}

export function finishPlan(data: PlannerData, planId: string, now: Date): PlannerData {
  const planIndex = data.plans.findIndex(plan => plan.id === planId && !plan.deleted)
  if (planIndex === -1) {
    return data
  }
  
  const updatedPlans = [...data.plans]
  updatedPlans[planIndex] = touch({ ...updatedPlans[planIndex], finished: true }, now)
  
  // Update tasks that were part of this plan
  const updatedTasks = data.tasks.map(task => {
    if (task.focusId === planId && !task.done && !task.deleted) {
      return touch({ ...task, focusId: null }, now)
    }
    return task
  })
  
  return {
    ...data,
    plans: updatedPlans,
    tasks: updatedTasks
  }
}

export function currentPlan(data: PlannerData, today: DateString): FocusPlan | null {
  // Get all live, non-finished plans that start on or before today
  const activePlans = data.plans
    .filter(plan => !plan.deleted && !plan.finished && plan.start <= today)
    .sort((a, b) => a.start.localeCompare(b.start))
  
  if (activePlans.length > 0) {
    return activePlans[0]
  }
  
  // If no active plans, get the first live, non-finished plan
  const nextPlan = data.plans
    .filter(plan => !plan.deleted && !plan.finished)
    .sort((a, b) => a.start.localeCompare(b.start))
    .at(0)
  
  return nextPlan || null
}

export function planProgress(data: PlannerData, planId: string): { done: number; total: number } {
  const plan = data.plans.find(p => p.id === planId && !p.deleted)
  if (!plan) {
    return { done: 0, total: 0 }
  }
  
  const tasksInPlan = data.tasks.filter(task => task.focusId === planId && !task.deleted)
  const total = tasksInPlan.length
  const done = tasksInPlan.filter(task => task.done).length
  
  return { done, total }
}
