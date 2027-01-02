/** Whether a work order's build is on the test site, where Ben can try it
 * ("Planner: tell me a build is ready only once it is on the test site, and still ship one I approve early"). */
import type { Task } from './types.ts'
import { outOfQueue } from './outOfQueue.ts'
import { stage } from './stage.ts'
import { STAGE_NAMES } from './workText.ts'

/** The check the runner gives a work order once its build is on the test site, failed when it could not put it there
 * (ON_TEST in spec/work_release.py). */
const ON_TEST = 'on the test site'

/** True when the latest passing build or fix is on the test site: a passed check no older than it. */
export function onTestSite(task: Task): boolean {
  const built = (task.work?.steps ?? []).filter((s) => (s.role === 'build' || s.role === 'fix') && s.result === 'passed')
    .map((s) => Date.parse(s.at))
  return (task.work?.checks ?? []).some((c) => c.name === ON_TEST && c.passed && built.every((at) => Date.parse(c.at) >= at))
}

/** For a reviewed build that is not on the test site yet: that the runner puts it there, or why its last try stopped. */
export function notOnTestYet(task: Task): string | undefined {
  const now = stage(task)
  if ((now !== 'waiting for Ben' && now !== 'approved') || onTestSite(task)) return undefined
  const out = outOfQueue(task)
  const last = (task.work?.checks ?? []).filter((c) => c.name === ON_TEST).at(-1)
  if (last === undefined || last.passed) return 'Not on the test site yet: ' + (out ? 'it was taken out of the queue. Press Start work to carry on.' : 'the runner puts it there on its next pass.')
  return 'Not on the test site yet. The last try stopped: ' + (last.output ?? 'no reason given') + (out ? '. It was taken out of the queue: press Start work to try again.' : '. The runner tries again on each pass.')
}

/** The task's stage in words, a reviewed build saying it is going onto the test site until it is there; null with no work order. */
export function stageText(task: Task): string | null {
  const now = stage(task)
  if (now === null) return null
  return now === 'waiting for Ben' && notOnTestYet(task) !== undefined ? 'Going onto the test site' : STAGE_NAMES[now]
}
