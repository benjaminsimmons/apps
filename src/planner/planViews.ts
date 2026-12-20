import type { DateString, FocusPlan, PlannerData } from './types.ts'
import { live } from '../shared/records.ts'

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
