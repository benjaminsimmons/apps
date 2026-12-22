import type { PlannerData, Task, Waiting } from './types.ts'
import { editTask, MAX_NOTES } from './tasks.ts'
import { PlannerError } from './lists.ts'
import { activeTasks } from './views.ts'
import { todayString } from '../shared/dates.ts'

/** What a task can wait for Ben to do, with its name, in the order the Waiting page shows them. */
export const WAITING: [Waiting, string][] = [['plan', 'Plan to approve'], ['build', 'Build to check']]

/** The name of what the task waits for, or '' when nothing is. */
export function waitingText(task: Task): string {
  return WAITING.find(([w]) => w === task.waiting)?.[1] ?? ''
}

/** The open tasks waiting for Ben, split into plans to approve and builds to check, each in Planner's usual order. */
export function waitingTasks(data: PlannerData): Record<Waiting, Task[]> {
  const open = activeTasks(data).filter((t) => !t.done)
  return { plan: open.filter((t) => t.waiting === 'plan'), build: open.filter((t) => t.waiting === 'build') }
}

/** Approves what the task waits for: nothing is waiting any more. */
export function approve(data: PlannerData, taskId: string, now: Date): PlannerData {
  return editTask(data, taskId, { waiting: null }, now)
}

/** Sends the task back: nothing is waiting any more, and its notes gain a line dated today, "Changes asked for", with what to change when given. */
export function askForChanges(data: PlannerData, taskId: string, what: string, now: Date): PlannerData {
  const task = activeTasks(data).find((t) => t.id === taskId)
  if (task === undefined) return data
  const text = what.trim().replace(/\s*\n\s*/g, ' ')
  const line = todayString(now) + ': Changes asked for' + (text === '' ? '.' : ': ' + text)
  const notes = task.notes.trimEnd() === '' ? line : task.notes.trimEnd() + '\n' + line
  if (notes.length > MAX_NOTES) throw new PlannerError('The notes would be over 5,000 characters: shorten them in Task details first.')
  return editTask(data, taskId, { waiting: null, notes }, now)
}
