import type { Area, DateString, FocusPlan, PlannerData } from './types.ts'
import { checkName } from './lists.ts'
import { isValidDate } from './dates.ts'
import { live } from '../shared/records.ts'
import { PlannerError } from './lists.ts'

export const MAX_GOAL = 300

export function setExtras(data: PlannerData, on: boolean): PlannerData {
  return {
    ...data,
    settings: {
      ...data.settings,
      extras: on,
    },
  }
}

export function setMoveButtons(data: PlannerData, on: boolean): PlannerData {
  return {
    ...data,
    settings: {
      ...data.settings,
      moveButtons: on,
    },
  }
}

export function setAreaArchived(data: PlannerData, areaId: string, on: boolean, now: Date): PlannerData {
  const areaIndex = data.areas.findIndex(a => a.id === areaId)
  if (areaIndex === -1) return data
  
  const updatedAreas = [...data.areas]
  if (on) {
    updatedAreas[areaIndex] = {
      ...updatedAreas[areaIndex],
      archived: true,
      updatedAt: now.toISOString(),
    }
  } else {
    // Remove the archived key
    const area = { ...updatedAreas[areaIndex] }
    delete area.archived
    area.updatedAt = now.toISOString()
    updatedAreas[areaIndex] = area
  }
  
  return {
    ...data,
    areas: updatedAreas,
  }
}

export function addArea(data: PlannerData, name: string, id: string, now: Date): PlannerData {
  const areaNames = live(data.areas).map(area => area.name)
  const checkedName = checkName(name, 'area', areaNames)
  
  const newArea = {
    id,
    name: checkedName,
    updatedAt: now.toISOString(),
  }
  
  return {
    ...data,
    areas: [...data.areas, newArea],
  }
}

export function deleteArea(data: PlannerData, areaId: string, now: Date): PlannerData {
  const areaIndex = data.areas.findIndex(a => a.id === areaId)
  if (areaIndex === -1) return data
  
  const updatedAreas = [...data.areas]
  updatedAreas[areaIndex] = {
    ...updatedAreas[areaIndex],
    deleted: true,
    updatedAt: now.toISOString(),
  }
  
  const updatedLists = data.lists.map(list => {
    if (list.areaId === areaId) {
      return {
        ...list,
        areaId: null,
        updatedAt: now.toISOString(),
      }
    }
    return list
  })
  
  return {
    ...data,
    areas: updatedAreas,
    lists: updatedLists,
  }
}

export function renameArea(data: PlannerData, areaId: string, name: string, now: Date): PlannerData {
  const area = data.areas.find(a => a.id === areaId)
  if (!area || area.deleted) return data
  
  const otherAreas = live(data.areas).filter(a => a.id !== areaId)
  const areaNames = otherAreas.map(a => a.name)
  const checkedName = checkName(name, 'area', areaNames)
  
  const updatedArea = {
    ...area,
    name: checkedName,
    updatedAt: now.toISOString(),
  }
  
  const areas = data.areas.map(a => a.id === areaId ? updatedArea : a)
  
  return {
    ...data,
    areas,
  }
}

export function orderAreas(data: PlannerData, areaIds: string[], now: Date): PlannerData {
  const liveAreasSet = new Set(live(data.areas).map(a => a.id))
  
  // Validate all area IDs exist
  for (const id of areaIds) {
    if (!liveAreasSet.has(id)) {
      throw new PlannerError('That area no longer exists.')
    }
  }
  
  // Check for duplicates
  const seen = new Set<string>()
  for (const id of areaIds) {
    if (seen.has(id)) {
      throw new PlannerError('Name each area once.')
    }
    seen.add(id)
  }
  
  // Get all live areas
  const allLiveAreas = live(data.areas)
  
  // Create a map of the ordered areas
  const orderedMap = new Map<string, number>()
  let rank = 1
  
  // First, add the specified areas in order
  for (const id of areaIds) {
    orderedMap.set(id, rank++)
  }
  
  // Then, add the remaining live areas in their current order
  for (const area of allLiveAreas) {
    if (!orderedMap.has(area.id)) {
      orderedMap.set(area.id, rank++)
    }
  }
  
  const updatedAreas = data.areas.map(area => {
    if (area.deleted) return area
    const newRank = orderedMap.get(area.id)
    if (newRank === undefined) return area
    
    // Only update if rank changes
    if (area.rank !== newRank) {
      return {
        ...area,
        rank: newRank,
        updatedAt: now.toISOString(),
      }
    }
    
    return {
      ...area,
      rank: newRank,
    }
  })
  
  return {
    ...data,
    areas: updatedAreas,
  }
}

export function liveAreas(data: PlannerData): Area[] {
  const areas = live(data.areas)
  return [...areas].sort((a, b) => {
    if (a.rank === undefined && b.rank === undefined) return 0
    if (a.rank === undefined) return 1
    if (b.rank === undefined) return -1
    if (a.rank !== b.rank) return a.rank - b.rank
    return 0
  })
}

export function addPlan(data: PlannerData, name: string, goal: string, start: DateString, end: DateString, id: string, now: Date): PlannerData {
  const planNames = live(data.plans).map(plan => plan.name)
  const checkedName = checkName(name, 'Focus plan', planNames)
  
  const trimmedGoal = goal.trim()
  if (trimmedGoal.length > MAX_GOAL) {
    throw new PlannerError('Goals can be at most 300 characters.')
  }
  
  if (!isValidDate(start) || !isValidDate(end)) {
    throw new PlannerError('Choose real start and end dates.')
  }
  
  if (end < start) {
    throw new PlannerError('The end date must be on or after the start date.')
  }
  
  const newPlan: FocusPlan = {
    id,
    name: checkedName,
    goal: trimmedGoal,
    start,
    end,
    finished: false,
    updatedAt: now.toISOString(),
  }
  
  return {
    ...data,
    plans: [...data.plans, newPlan],
  }
}

export function finishPlan(data: PlannerData, planId: string, now: Date): PlannerData {
  const planIndex = data.plans.findIndex(p => p.id === planId)
  if (planIndex === -1) return data
  
  const updatedPlans = [...data.plans]
  updatedPlans[planIndex] = {
    ...updatedPlans[planIndex],
    finished: true,
    updatedAt: now.toISOString(),
  }
  
  const updatedTasks = data.tasks.map(task => {
    if (task.focusId === planId && !task.done && !task.deleted) {
      return {
        ...task,
        focusId: null,
        updatedAt: now.toISOString(),
      }
    }
    return task
  })
  
  return {
    ...data,
    plans: updatedPlans,
    tasks: updatedTasks,
  }
}

export function currentPlan(data: PlannerData, today: DateString): FocusPlan | null {
  const livePlans = live(data.plans)
  
  // Find the first plan that is not finished and whose start date is on or before today
  const activePlan = livePlans.find(plan => !plan.finished && plan.start <= today)
  
  if (activePlan) {
    return activePlan
  }
  
  // If no active plan, find the first non-finished plan
  const firstNonFinished = livePlans.find(plan => !plan.finished)
  
  return firstNonFinished || null
}

export function openPlans(data: PlannerData): FocusPlan[] {
  return live(data.plans)
    .filter(plan => !plan.finished)
    .sort((a, b) => {
      if (a.start === b.start) return 0
      return a.start < b.start ? -1 : 1
    })
}

export function runningPlans(data: PlannerData, today: DateString): FocusPlan[] {
  return openPlans(data).filter(plan => plan.start <= today)
}

export function daysLeft(plan: FocusPlan, today: DateString): string {
  const [ty, tm, td] = today.split('-').map(Number)
  const [ey, em, ed] = plan.end.split('-').map(Number)
  
  const diffDays = Math.round((Date.UTC(ey, em - 1, ed) - Date.UTC(ty, tm - 1, td)) / 86_400_000)
  
  if (diffDays < 0) {
    return 'Past its end date'
  }
  
  if (diffDays === 0) {
    return 'Ends today'
  }
  
  if (diffDays === 1) {
    return '1 day left'
  }
  
  return `${diffDays} days left`
}

export function planProgress(data: PlannerData, planId: string): { done: number; total: number } {
  const plan = data.plans.find(p => p.id === planId)
  if (!plan) {
    return { done: 0, total: 0 }
  }
  
  const tasksInPlan = data.tasks.filter(task => task.focusId === planId)
  const liveTasks = live(tasksInPlan)
  
  const done = liveTasks.filter(task => task.done).length
  const total = liveTasks.length
  
  return { done, total }
}

export function setPlanDates(data: PlannerData, planId: string, start: DateString, end: DateString, now: Date): PlannerData {
  const planIndex = data.plans.findIndex(p => p.id === planId)
  if (planIndex === -1) return data
  
  if (!isValidDate(start) || !isValidDate(end)) {
    throw new PlannerError('Choose real start and end dates.')
  }
  
  if (end < start) {
    throw new PlannerError('The end date must be on or after the start date.')
  }
  
  const updatedPlans = [...data.plans]
  updatedPlans[planIndex] = {
    ...updatedPlans[planIndex],
    start,
    end,
    updatedAt: now.toISOString(),
  }
  
  return {
    ...data,
    plans: updatedPlans,
  }
}
