/** Start work from Planner: a new work order on a task, or on each open task of a Focus plan, with who does each role
 * from the Agents page ("Planner: start work on a task or a Focus plan from Planner"). */
import type { PlannerData, Task } from './types.ts'
import type { AgentName, Role, WorkOrder } from './workTypes.ts'
import { ROLES } from './workShape.ts'
import { ladderInUse } from './agentSettings.ts'
import { activeTasks } from './views.ts'
import { PlannerError } from './lists.ts'
import { touch } from '../shared/records.ts'
import { isDevTask } from './codingSetting.ts'
import { outOfQueue, setQueue } from './outOfQueue.ts'

/** A new work order: the first agent in use for each role on the Agents page, no steps, checks or documents yet. */
export function newWork(data: PlannerData, now: Date): WorkOrder {
  const roles: Partial<Record<Role, AgentName>> = {}
  for (const role of ROLES) {
    const first = ladderInUse(data, role)[0]
    if (first !== undefined) roles[role] = first
  }
  return { roles, steps: [], checks: [], cost: { claudeTokens: 0, geminiTokens: 0, qwenMinutes: 0 }, documents: [], startedAt: now.toISOString() }
}

/** True when work can start on the task: it is open, not deleted, has no work order yet or was taken out of the queue, and, given the data, is in a
 * development area ("Planner: Start work only on development tasks, so a mixed sprint never sends personal tasks to the runner"). */
export function canStart(task: Task, data?: PlannerData): boolean {
  return (task.work === undefined || outOfQueue(task)) && !task.done && task.deleted !== true && (data === undefined || isDevTask(data, task))
}

export const NOTHING_TO_START = 'Work has already started on these tasks, or they are done.'

/** Starts work on each task named that can start, or puts it back in the queue where it left off, each with its own change time; the others are left as they were.
 * Throws when none of them can start. */
export function startWork(data: PlannerData, taskIds: string[], now: Date): PlannerData {
  const ids = new Set(taskIds)
  if (!data.tasks.some((t) => ids.has(t.id) && canStart(t, data))) throw new PlannerError(NOTHING_TO_START)
  return { ...data, tasks: data.tasks.map((t) => {
    if (!ids.has(t.id) || !canStart(t, data)) return t
    return t.work === undefined ? touch({ ...t, work: newWork(data, now) }, now) : setQueue(t, false, now)
  }) }
}

/** The open tasks of the Focus plan that have no work order yet, in Planner's usual order. One taken out of the queue is
 * not among them: only its own Start work puts it back. */
export function planTasksToStart(data: PlannerData, planId: string): Task[] {
  return activeTasks(data).filter((t) => t.focusId === planId && t.work === undefined && canStart(t, data))
}
