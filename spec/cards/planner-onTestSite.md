# planner onTestSite.ts

**File:** `src/planner/onTestSite.ts`
**Tests:** `tests/planner-onTestSite.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/stage.ts`

## Purpose
Whether a work order's build is on the test site, where Ben can try it, and what to say while it is not ("Planner: tell me a build is ready only once it is on the test site, and still ship one I approve early").

## Interface
```ts
import type { Task } from './types.ts'
export function onTestSite(task: Task): boolean
export function notOnTestYet(task: Task): string | undefined
```

## Rules
- **on**: true when the work order has a passed check named `on the test site` whose `at` is no earlier than every passed `build` or `fix` step; false with no work order.
- **fixed**: times are compared with `Date.parse`, so a fix after the check makes it false until a later check.
- **says**: `notOnTestYet` is `undefined` unless the stage is `waiting for Ben` or `approved` and the build is not on the test site. Then it is `Not on the test site yet: the runner puts it there on its next pass.`, or when the last check of that name failed, `Not on the test site yet. The last try stopped: <its output>. The runner tries again on each pass.`

## Out of scope
Putting the build there, and writing the check, which is `spec/work_release.py`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
/** Whether a work order's build is on the test site, where Ben can try it
 * ("Planner: tell me a build is ready only once it is on the test site, and still ship one I approve early"). */
import type { Task } from './types.ts'
import { stage } from './stage.ts'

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
  const last = (task.work?.checks ?? []).filter((c) => c.name === ON_TEST).at(-1)
  if (last === undefined || last.passed) return 'Not on the test site yet: the runner puts it there on its next pass.'
  return 'Not on the test site yet. The last try stopped: ' + (last.output ?? 'no reason given') + '. The runner tries again on each pass.'
}
```
