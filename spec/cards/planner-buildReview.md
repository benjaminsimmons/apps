# planner buildReview.ts

**File:** `src/planner/buildReview.ts`
**Tests:** `tests/planner-buildReview.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/workTypes.ts`, `src/planner/documentBlocks.ts`, `src/planner/decisions.ts`, `src/planner/workText.ts`

## Purpose
Reads a build review's short structure, the tester's walkthrough and the latest checks, for the review page and Waiting for you ("Planner: build reviews open as a short, structured page").

## Interface
```ts
import type { Task } from './types.ts'
import type { WorkCheck, WorkDocument } from './workTypes.ts'
import type { BlockLine } from './documentBlocks.ts'
export interface ReviewParts { summary: string; suggests: 'approve' | 'send back' | null; points: BlockLine[]; built: string[] }
export interface TryIt { open: string[]; steps: string[]; see: string[] }
export function reviewParts(body: string): ReviewParts | null
export function tryIt(body: string): TryIt
export function currentWalkthrough(task: Task): WorkDocument | undefined
export function latestChecks(task: Task): WorkCheck[]
export function checksText(checks: WorkCheck[]): string
export function testBuild(task: Task): string | undefined
```

## Rules
- **parts**: the review's parts are the lines under the headings `Summary`, `Recommendation`, `Check before you answer` and `What was built`, any heading level and letter case, list markers taken off. The runner asks for these names (`REVIEW_PARTS` in `spec/work_prompts.py`). `suggests` comes from how the recommendation starts, bold marks ignored.
- **missing**: with no Summary, `null`; a point that says only `None` or `Nothing …` is left out.
- **try**: `What to open`, `What to do` and `What you should see`, without the tester's `Cards checked:` line; a walkthrough without those headings gives its lines as the steps.
- **walkthrough**: the latest walkthrough, unless it was sent before the latest passing build or fix. The runner writes it before the review, so it is never compared with the review.
- **checks**: the last result of each check by name, leaving out a failure from before the latest passing build or fix, which is an earlier try's ("Planner: a build review shows only the checks of the build you are reviewing"), and text such as `3 passed, 1 failed`, or `none yet`.
- **test build**: the number in the output of a passed `on the test site` check, or undefined.

## Out of scope
Showing any of it.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH

/** The latest walkthrough, unless it was sent before the latest passing build or fix: then it is from an earlier build.
=======

/** When the latest passing build or fix was recorded. */
function lastBuilt(task: Task): string | undefined {
  return (task.work?.steps ?? []).filter((s) => (s.role === 'build' || s.role === 'fix') && s.result === 'passed').map((s) => s.at).sort().at(-1)
}

/** The latest walkthrough, unless it was sent before the latest passing build or fix: then it is from an earlier build.
>>>>>>> REPLACE
<<<<<<< SEARCH
  const last = latestRound(task, 'walkthrough')
  const built = (task.work?.steps ?? []).filter((s) => (s.role === 'build' || s.role === 'fix') && s.result === 'passed').map((s) => s.at).sort().at(-1)
  return last !== undefined && (built === undefined || last.submittedAt >= built) ? last : undefined
=======
  const last = latestRound(task, 'walkthrough')
  const built = lastBuilt(task)
  return last !== undefined && (built === undefined || last.submittedAt >= built) ? last : undefined
>>>>>>> REPLACE
<<<<<<< SEARCH
/** The last result of each check, in the order they first ran: a check that failed and then passed shows as passed. */
=======
/** The last result of each check, in the order they first ran: a check that failed and then passed shows as passed. A
 * failure from before the latest passing build or fix is an earlier try's, so it does not count ("Planner: a build review
 * shows only the checks of the build you are reviewing"). */
>>>>>>> REPLACE
<<<<<<< SEARCH
  for (const c of task.work?.checks ?? []) last.set(c.name, c)
=======
  const built = lastBuilt(task)
  for (const c of task.work?.checks ?? []) if (c.passed || built === undefined || Date.parse(c.at) >= Date.parse(built)) last.set(c.name, c)
>>>>>>> REPLACE
```
