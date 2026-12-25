# planner mainRelease.ts

**File:** `src/planner/mainRelease.ts`
**Tests:** `tests/planner-mainRelease.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/agentSettings.ts`, `src/planner/onTestSite.ts`, `src/planner/stage.ts`

## Purpose
The release to main as Waiting for you shows it ("Build queue: work orders approved on the test site are queued for release to main, with one approval for the release"), by the same rules as the runner's `spec/main_release.py`.

## Interface
```ts
import type { PlannerData } from './types.ts'
export interface MainRelease { queued: string[], held: string[], fixing: string[], approved: boolean }
export function mainRelease(data: PlannerData): MainRelease
```

## Rules
- **queue**: `queued` is the title of every task not deleted, done or not, with a passed `released` check and no passed `on main` check, in the data's order.
- **held**: `held` is the title of every open task not deleted with a passed `on the test site` check and no passed `released` check that waits for the person: its stage is `waiting for Ben` and `onTestSite` is true.
- **fixing** ("Planner: Release to main says when a held build is being fixed, with nothing for you to do"): `fixing` is the title of every other such task: sent back, being fixed or checked, or not on the test site again yet. It holds the release too.
- **approved**: true when `agentsOf(data).mainReleaseApprovedAt` is set and later than the latest `at` of any passed `on main` check.

## Out of scope
Showing it (`MainReleaseSection.tsx`); the release itself (`spec/main_release.py`).

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { agentsOf } from './agentSettings.ts'

=======
import { agentsOf } from './agentSettings.ts'
import { onTestSite } from './onTestSite.ts'
import { stage } from './stage.ts'

>>>>>>> REPLACE
<<<<<<< SEARCH
  /** The titles of open work orders on the test site still waiting for review, or sent back: they hold the release. */
  held: string[]
  /** True when the person's approval is later than the last release to main. */
=======
  /** The titles of open work orders on the test site waiting for the person's review: they hold the release. */
  held: string[]
  /** The titles of those that hold it with nothing for the person to do: being fixed, checked or put on the test site. */
  fixing: string[]
  /** True when the person's approval is later than the last release to main. */
>>>>>>> REPLACE
<<<<<<< SEARCH
  const held = live.filter((t) => t.done !== true && passed(t, 'on the test site').length > 0 && passed(t, 'released').length === 0).map((t) => t.title)
=======
  const held = live.filter((t) => t.done !== true && passed(t, 'on the test site').length > 0 && passed(t, 'released').length === 0)
  const theirs = (t: Task) => stage(t) === 'waiting for Ben' && onTestSite(t)
>>>>>>> REPLACE
<<<<<<< SEARCH
  return { queued, held, approved: at !== undefined && at > last }
=======
  return { queued, held: held.filter(theirs).map((t) => t.title), fixing: held.filter((t) => !theirs(t)).map((t) => t.title), approved: at !== undefined && at > last }
>>>>>>> REPLACE
```
