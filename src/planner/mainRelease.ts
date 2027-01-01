/** The release to main as Waiting for you shows it ("Build queue: work orders approved on the test site are queued for
 * release to main, with one approval for the release"): the same rules as the runner's spec/main_release.py. */
import type { PlannerData, Task } from './types.ts'
import { agentsOf } from './agentSettings.ts'
import { onTestSite } from './onTestSite.ts'
import { outOfQueue } from './outOfQueue.ts'
import { stage } from './stage.ts'
import { stoppedWhy } from './stoppedWork.ts'

export interface MainRelease {
  /** The titles of the tasks released on integration and not yet on main. */
  queued: string[]
  /** The titles of open work orders on the test site waiting for the person's review: they hold the release. */
  held: string[]
  /** The titles of those that hold it with nothing for the person to do: being fixed, checked or put on the test site. */
  fixing: string[]
  /** The titles of those whose work stopped: they hold it until the person presses Try again. */
  stopped: string[]
  /** The titles of those taken out of the queue before they were finished: they hold it until the person presses Start work. */
  out: string[]
  /** True when the person's approval is later than the last release to main. */
  approved: boolean
}

const passed = (t: Task, name: string) => (t.work?.checks ?? []).filter((c) => c.name === name && c.passed)

export function mainRelease(data: PlannerData): MainRelease {
  const live = data.tasks.filter((t) => t.deleted !== true)
  const queued = live.filter((t) => passed(t, 'released').length > 0 && passed(t, 'on main').length === 0).map((t) => t.title)
  const held = live.filter((t) => t.done !== true && passed(t, 'on the test site').length > 0 && passed(t, 'released').length === 0)
  const theirs = (t: Task) => stage(t) === 'waiting for Ben' && onTestSite(t)
  const unfinished = held.filter((t) => !theirs(t))
  const inQueue = unfinished.filter((t) => !outOfQueue(t))
  const titles = (tasks: Task[]) => tasks.map((t) => t.title)
  const last = live.flatMap((t) => passed(t, 'on main').map((c) => c.at)).sort().at(-1) ?? ''
  const at = agentsOf(data).mainReleaseApprovedAt
  return {
    queued, held: titles(held.filter(theirs)), fixing: titles(inQueue.filter((t) => stoppedWhy(t) === undefined)),
    stopped: titles(inQueue.filter((t) => stoppedWhy(t) !== undefined)), out: titles(unfinished.filter(outOfQueue)), approved: at !== undefined && at > last,
  }
}

/** True when the release waits only for the person to approve it. */
export function releaseWaits({ queued, held, fixing, stopped, out, approved }: MainRelease): boolean {
  return queued.length > 0 && held.length === 0 && fixing.length === 0 && stopped.length === 0 && out.length === 0 && !approved
}
