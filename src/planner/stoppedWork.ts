/** Work that stopped because no agent is left for its next step, and giving the agents fresh tries
 * ("Build queue: when an agent uses up its tries at a build or fix, the task tells you and says what you can do"). */
import type { PlannerData, Task } from './types.ts'
import { touch } from '../shared/records.ts'
import { activeTasks } from './views.ts'
import { stage } from './stage.ts'
import { toDecide } from './workWaiting.ts'

/** The check the runner gives a work order when no agent is left for its next step (STOPPED in spec/work_order.py). */
export const STOPPED = 'stopped'

/** Why the task's work stopped, or undefined when it has not, waits for an answer instead, or Try again was pressed since. */
export function stoppedWhy(task: Task): string | undefined {
  const work = task.work
  if (work === undefined || stage(task) === 'dropped' || toDecide(task) !== undefined) return undefined
  const again = Date.parse(work.triedAgainAt ?? '') || 0
  const check = work.checks.find((c) => c.name === STOPPED && Date.parse(c.at) > again)
  return check === undefined ? undefined : check.output ?? 'No reason was given.'
}

/** Every open task whose work stopped, in Planner's usual order. */
export function stoppedWork(data: PlannerData): { task: Task; why: string }[] {
  return activeTasks(data).filter((t) => !t.done).flatMap((task) => {
    const why = stoppedWhy(task)
    return why === undefined ? [] : [{ task, why }]
  })
}

/** A time after the task stopped, even on a device whose clock is behind the runner's: a whole second, as the runner's times have. */
function afterStop(task: Task, now: Date): string {
  const stops = (task.work?.checks ?? []).filter((c) => c.name === STOPPED).map((c) => Date.parse(c.at) + 1000)
  return new Date(Math.max(now.getTime(), ...stops)).toISOString()
}

/** Gives the stopped task's agents fresh tries: the runner counts only the steps after this time. A task that has not
 * stopped is left as it was. */
export function tryAgain(data: PlannerData, taskId: string, now: Date): PlannerData {
  return { ...data, tasks: data.tasks.map((t) => (t.id !== taskId || t.work === undefined || stoppedWhy(t) === undefined ? t
    : touch({ ...t, work: { ...t.work, triedAgainAt: afterStop(t, now) } }, now))) }
}
