/** The release to main as Waiting for you shows it ("Build queue: work orders approved on the test site are queued for
 * release to main, with one approval for the release"): the same rules as the runner's spec/main_release.py. */
import type { PlannerData, Task } from './types.ts'
import { agentsOf } from './agentSettings.ts'

export interface MainRelease {
  /** The titles of the tasks released on integration and not yet on main. */
  queued: string[]
  /** The titles of open work orders on the test site still waiting for review, or sent back: they hold the release. */
  held: string[]
  /** True when the person's approval is later than the last release to main. */
  approved: boolean
}

const passed = (t: Task, name: string) => (t.work?.checks ?? []).filter((c) => c.name === name && c.passed)

export function mainRelease(data: PlannerData): MainRelease {
  const live = data.tasks.filter((t) => t.deleted !== true)
  const queued = live.filter((t) => passed(t, 'released').length > 0 && passed(t, 'on main').length === 0).map((t) => t.title)
  const held = live.filter((t) => t.done !== true && passed(t, 'on the test site').length > 0 && passed(t, 'released').length === 0).map((t) => t.title)
  const last = live.flatMap((t) => passed(t, 'on main').map((c) => c.at)).sort().at(-1) ?? ''
  const at = agentsOf(data).mainReleaseApprovedAt
  return { queued, held, approved: at !== undefined && at > last }
}
