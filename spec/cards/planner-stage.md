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
- **order**: the first that applies: `dropped` (any decision is `drop`); `cards` (a cards agent is named, `work.roles.cards` not blank, and no document of type `cards` exists); `cards` (cards need approval and `approved(task, 'cards')` is false); `build` (no passed build step); `test` (no passed test step by an agent other than the last passed build step's); `review` (no build review document); `sent back` (the latest build review round's decision is `send back`); `waiting for Ben` (that round is not approved); `released` (a passed check named `released`); otherwise `approved`.
- **decisions-only**: nothing stored on the task, such as a `stage` field, changes the result; only `work` and `decisions` do.
- **cards-first** ("Build queue: a work order with a cards agent runs the cards step first"): while `work.roles.cards` names an agent and the work order has no cards document, the stage is `cards`, even after a build step, matching the runner's `stage` in `spec/work_order.py`.
- **cards-approval**: `cardsNeedApproval` is true when `work.touchesSavedData` is true, the cards role is `gemini`, or a cards document is by `gemini`.

## Out of scope
Showing the stage, which `WorkOrderPanel.tsx` does.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { approved, decisionOn, latestRound } from './decisions.ts'

=======
import { approved, decisionOn, latestRound } from './decisions.ts'

/** A build step's note when a passed build failed a trust check run later, as spec/work_order.py writes it. */
const RECHECK_FAILED = 're-checked and failed: '

/** The model behind an agent: Claude in the cloud is Claude, so it never tests Claude's build (spec/work_order.py MODEL_OF). */
const modelOf = (agent: string): string => (agent === 'claude-cloud' ? 'claude' : agent)

>>>>>>> REPLACE
<<<<<<< SEARCH
 * dropped, cards (a cards agent is named and no cards document exists, or the cards need approval), build, test (by an agent other than the builder), review, waiting for Ben, sent back, released, approved. */
=======
 * dropped, cards (a cards agent is named and no cards document exists, or the cards need approval), build (none passed since the last failed re-check), test (by a model other than the builder's), review, waiting for Ben, sent back, released, approved. */
>>>>>>> REPLACE
<<<<<<< SEARCH
  const builder = work.steps.filter((s) => s.role === 'build' && s.result === 'passed').at(-1)
=======
  // A failed re-check undoes the builds before it.
  const undone = work.steps.map((s) => s.role === 'build' && s.result === 'failed' && (s.note ?? '').startsWith(RECHECK_FAILED)).lastIndexOf(true)
  const builder = work.steps.slice(undone + 1).filter((s) => s.role === 'build' && s.result === 'passed').at(-1)
>>>>>>> REPLACE
<<<<<<< SEARCH
  if (!work.steps.some((s) => s.role === 'test' && s.result === 'passed' && s.agent !== builder.agent)) return 'test'
=======
  if (!work.steps.some((s) => s.role === 'test' && s.result === 'passed' && modelOf(s.agent) !== modelOf(builder.agent))) return 'test'
>>>>>>> REPLACE
```
