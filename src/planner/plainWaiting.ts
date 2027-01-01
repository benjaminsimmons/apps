/** The tasks App Builder's Waiting for you lists besides work orders ("Planner: Waiting for you moves to App Builder"). */
import type { PlannerData, Task, Waiting } from './types.ts'
import { waitingTasks } from './waiting.ts'
import { codingOn } from './codingSetting.ts'
import { workWaiting } from './workWaiting.ts'
import { stoppedWork } from './stoppedWork.ts'

/** Those with the Waiting for you field set, but for those whose work order waits or has stopped, which show once, as that. */
export function plainWaiting(data: PlannerData): Record<Waiting, Task[]> {
  const inWork = new Set(codingOn(data) ? [...workWaiting(data), ...stoppedWork(data)].map((w) => w.task.id) : [])
  const { plan, build } = waitingTasks(data)
  return { plan: plan.filter((t) => !inWork.has(t.id)), build: build.filter((t) => !inWork.has(t.id)) }
}
