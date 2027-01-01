import type { DateString, FocusPlan, PlannerData } from './types.ts'
import { PlannerError, checkName } from './lists.ts'
import { isValidDate } from './dates.ts'
import { live } from '../shared/records.ts'

export const MAX_GOAL = 300

export function addPlan(data: PlannerData, name: string, goal: string, start: DateString, end: DateString, id: string, now: Date, sprint = false): PlannerData {
  const planNames = live(data.plans).map(plan => plan.name)
  const checkedName = checkName(name, sprint ? 'Sprint' : 'Focus plan', planNames)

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
    ...(sprint ? { sprint } : {}),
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

  const leaving = data.tasks.filter(task => task.focusId === planId && !task.done && !task.deleted).map(task => task.id)
  const old = data.plans[planIndex].carried
  const before = Array.isArray(old) ? old.filter(id => typeof id === 'string') : []
  const carried = [...before, ...leaving.filter(id => !before.includes(id))]
  const updatedPlans = [...data.plans]
  updatedPlans[planIndex] = {
    ...updatedPlans[planIndex],
    finished: true,
    carried,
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

/** Renames a plan and changes its goal, with the same checks as a new plan. */
export function setPlanDetails(data: PlannerData, planId: string, name: string, goal: string, now: Date): PlannerData {
  const plan = data.plans.find(p => p.id === planId)
  if (!plan || plan.deleted) return data

  const otherNames = live(data.plans).filter(p => p.id !== planId).map(p => p.name)
  const checkedName = checkName(name, plan.sprint === true ? 'Sprint' : 'Focus plan', otherNames)

  const trimmedGoal = goal.trim()
  if (trimmedGoal.length > MAX_GOAL) {
    throw new PlannerError('Goals can be at most 300 characters.')
  }

  return {
    ...data,
    plans: data.plans.map(p => p.id === planId ? { ...p, name: checkedName, goal: trimmedGoal, updatedAt: now.toISOString() } : p),
  }
}

/** Opens a finished plan again. Tasks that left it when it finished stay out of it. */
export function reopenPlan(data: PlannerData, planId: string, now: Date): PlannerData {
  const plan = data.plans.find(p => p.id === planId)
  if (!plan || plan.deleted) return data

  return {
    ...data,
    plans: data.plans.map(p => p.id === planId ? { ...p, finished: false, updatedAt: now.toISOString() } : p),
  }
}
