/** Taking one started task out of the build queue, and putting it back
 * ("App Builder: take one task out of the build queue without stopping the rest"). The latest press wins, whoever else saved the task meanwhile. */
import type { PlannerData, Task } from './types.ts'
import type { WorkOrder } from './workTypes.ts'
import { touch } from '../shared/records.ts'
import { activeTasks } from './views.ts'

/** True while the task's work order is out of the queue: the runner takes no step of it. */
export const outOfQueue = (task: Task): boolean => task.work?.queue?.out === true

/** Every open task taken out of the queue, in Planner's usual order. */
export const takenOut = (data: PlannerData): Task[] => activeTasks(data).filter((t) => !t.done && outOfQueue(t))

/** Takes the task out of the queue, or puts it back; a task with no work order, or already so, is left as it was.
 * Its time is after the task's last change, so the press counts even on a device whose clock is behind. */
export function setQueue(task: Task, out: boolean, now: Date): Task {
  if (task.work === undefined || outOfQueue(task) === out) return task
  const last = Math.max(Date.parse(task.updatedAt) || 0, Date.parse(task.work.queue?.at ?? '') || 0)
  const at = new Date(Math.max(now.getTime(), last + 1))
  return touch({ ...task, work: { ...task.work, queue: { out, at: at.toISOString() } } }, at)
}

export function takeOut(data: PlannerData, taskId: string, now: Date): PlannerData {
  return { ...data, tasks: data.tasks.map((t) => (t.id === taskId ? setQueue(t, true, now) : t)) }
}

/** The work order with the later press of the two. */
export function withLaterQueue(work: WorkOrder, other: WorkOrder | undefined): WorkOrder {
  return other?.queue !== undefined && other.queue.at > (work.queue?.at ?? '') ? { ...work, queue: other.queue } : work
}

/** The merged tasks with the later press from either side, so a step the runner saves at the same moment never undoes it. */
export function keepQueue(merged: Task[], ...sides: Task[][]): Task[] {
  const presses = new Map<string, WorkOrder[]>()
  for (const t of sides.flat()) if (t.work?.queue !== undefined) presses.set(t.id, [...(presses.get(t.id) ?? []), t.work])
  return merged.map((t) => {
    if (t.work === undefined) return t
    const work = (presses.get(t.id) ?? []).reduce(withLaterQueue, t.work)
    return work === t.work ? t : { ...t, work }
  })
}
