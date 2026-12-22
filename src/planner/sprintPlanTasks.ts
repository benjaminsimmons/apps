import type { FocusPlan, PlannerData, Task } from './types.ts'
import { openPlans } from './planViews.ts'
import { live } from '../shared/records.ts'

export interface SprintPlan {
  plan: FocusPlan
  /** The plan's tasks that are not done, in the order they are saved. */
  tasks: Task[]
}

export function sprintPlans(data: PlannerData): SprintPlan[] {
  const plans = openPlans(data)
  const tasks = live(data.tasks)
  
  return plans.map(plan => {
    const planTasks = tasks
      .filter(task => task.focusId === plan.id && !task.done && !task.deleted)
    
    return {
      plan,
      tasks: planTasks
    }
  })
}
