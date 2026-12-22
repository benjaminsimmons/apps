# planner stage.ts

**File:** `src/planner/stage.ts`
**Tests:** `tests/planner-stage.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/workTypes.ts`, `src/planner/decisions.ts`

## Purpose
Where a task's work stands, worked out from its work order and Ben's decisions only, and never stored ("Planner: a work order on each task (roles, stage, agent per step, checks, cost)").

## Interface
```ts
import type { Task } from './types.ts'
import type { Stage } from './workTypes.ts'
export function cardsNeedApproval(task: Task): boolean
export function stage(task: Task): Stage | null
```

## Rules
- **no-work**: a task with no `work` has stage `null`.
- **order**: the first that applies: `dropped` (any decision is `drop`); `cards` (cards need approval and `approved(task, 'cards')` is false); `build` (no passed build step); `test` (no passed test step by an agent other than the last passed build step's); `review` (no build review document); `sent back` (the latest build review round's decision is `send back`); `waiting for Ben` (that round is not approved); `released` (a passed check named `released`); otherwise `approved`.
- **decisions-only**: nothing stored on the task, such as a `stage` field, changes the result; only `work` and `decisions` do.
- **cards-approval**: `cardsNeedApproval` is true when `work.touchesSavedData` is true, the cards role is `gemini`, or a cards document is by `gemini`.

## Out of scope
Showing the stage, which `WorkOrderPanel.tsx` does.

## Exact code
Tested in a scratch copy; the runner applies it.

```
/** Where a task's work stands, worked out from its work order and Ben's decisions only; never stored
 * ("Planner: a work order on each task (roles, stage, agent per step, checks, cost)"). */
import type { Task } from './types.ts'
import type { Stage } from './workTypes.ts'
import { approved, decisionOn, latestRound } from './decisions.ts'

/** True when the task's cards need Ben's approval before the build: Gemini writes or wrote them, or the task changes saved data. */
export function cardsNeedApproval(task: Task): boolean {
  const work = task.work
  if (work === undefined) return false
  return work.touchesSavedData === true || work.roles.cards === 'gemini' || work.documents.some((d) => d.type === 'cards' && d.by === 'gemini')
}

/** The task's stage, or null when it has no work order. The first that applies, in this order:
 * dropped, cards, build, test (by an agent other than the builder), review, waiting for Ben, sent back, released, approved. */
export function stage(task: Task): Stage | null {
  const work = task.work
  if (work === undefined) return null
  if ((task.decisions ?? []).some((d) => d.answer === 'drop')) return 'dropped'
  if (cardsNeedApproval(task) && !approved(task, 'cards')) return 'cards'
  const builder = work.steps.filter((s) => s.role === 'build' && s.result === 'passed').at(-1)
  if (builder === undefined) return 'build'
  if (!work.steps.some((s) => s.role === 'test' && s.result === 'passed' && s.agent !== builder.agent)) return 'test'
  const review = latestRound(task, 'build review')
  if (review === undefined) return 'review'
  const answer = decisionOn(task, review)
  if (answer?.answer === 'send back') return 'sent back'
  if (!approved(task, 'build review')) return 'waiting for Ben'
  return work.checks.some((c) => c.name === 'released' && c.passed) ? 'released' : 'approved'
}
```
