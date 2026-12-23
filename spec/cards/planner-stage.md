# planner stage.ts

**File:** `src/planner/stage.ts`
**Tests:** `tests/planner-stage.test.ts`, `tests/planner-stage-shared.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/workTypes.ts`, `src/planner/decisions.ts`

## Purpose
Where a task's work stands, worked out from its work order and Ben's decisions only, and never stored ("Planner: a work order on each task (roles, stage, agent per step, checks, cost)"). It must give the same stage as the runner's `stage` in `spec/work_order.py` on every case in `spec/fixtures/stage-cases.json`.

## Interface
```ts
import type { Task } from './types.ts'
import type { Stage } from './workTypes.ts'
export function cardsNeedApproval(task: Task): boolean
export function stage(task: Task): Stage | null
```

## Rules
- **no-work**: a task with no `work` has stage `null`.
- **order**: the first of these that applies is the stage:
  - `dropped`: any of `task.decisions` has the answer `drop`;
  - `cards`: the cards-first rule below;
  - `cards`: the cards-sent-back rule below;
  - `cards`: `cardsNeedApproval(task)` is true and `approved(task, 'cards')` is false;
  - `build`: there is no standing build (the recheck rule below);
  - `test`: the model rule below finds no test that counts;
  - `review`: `latestRound(task, 'build review')` is undefined;
  - `sent back`: `decisionOn(task, review)` for that latest build review has the answer `send back`;
  - `waiting for Ben`: `approved(task, 'build review')` is false;
  - `released`: a check in `work.checks` is named `released` and passed;
  - otherwise `approved`.
- **cards-first** ("Build queue: a work order with a cards agent runs the cards step first"): while `work.roles.cards` names an agent (not missing and not blank) and `work.documents` holds no document of type `cards`, the stage is `cards`, even after a build step.
- **cards-sent-back** ("Build queue: new cards give the builders fresh tries"): when `latestRound(task, 'cards')` exists and `decisionOn(task, thatRound)` has the answer `send back`, the stage is `cards`, whoever wrote the cards and whether or not they need approval. Example: cards round 1 by `claude`, a passed cards step, then build steps by `qwen` and `claude` that both handed off; with no decisions the stage is `build`, and once Ben sends round 1 back it is `cards`. Once a round 2 exists with no decision, this rule no longer applies. A later `approve` on round 1 also ends it, since `decisionOn` gives the last decision written.
- **fresh-start** ("Build queue: new cards give the builders fresh tries"): the counted steps are the steps after the last step in `work.steps` with role `cards` and result `passed`, or all steps when there is none. A cards step that failed or handed off does not start afresh. The recheck and model rules look only at the counted steps. Example: steps cards passed, build `qwen` passed, test `gemini` passed, cards passed: the stage is `build`. Add a passed build by `qwen` and it is `test`; then a passed test by `gemini` and it is `review`.
- **recheck**: among the counted steps, a build step with result `failed` whose `note` starts with `re-checked and failed: ` undoes every passed build before it. The standing builds are the passed build steps after the last such step, or all passed build steps among the counted steps when there is none. The builder is the agent of the last standing build. A fix step never makes its agent the builder. A failed build with any other note, such as `failed: vitest`, undoes nothing.
- **model**: a test counts when it is a counted step with role `test`, result `passed`, and an agent whose model differs from the builder's. An agent's model is `claude` for `claude-cloud`; every other agent is its own model. So a passed test by `claude-cloud` after a build by `claude` does not count, and neither does one by `claude` after a build by `claude-cloud`.
- **decisions-only**: nothing else stored on the task, such as a `stage` field, changes the result; only `work` and `decisions` do.
- **cards-approval**: `cardsNeedApproval` is false for a task with no `work`. Otherwise it is true when `work.touchesSavedData` is true, `work.roles.cards` is `gemini`, or a document of type `cards` is by `gemini`.

## Shape
```ts
import type { Task } from './types.ts'
import type { Stage, WorkStep } from './workTypes.ts'
import { approved, decisionOn, latestRound } from './decisions.ts'

/** A build step's note when a passed build failed a trust check run later, as spec/work_order.py writes it. */
const RECHECK_FAILED = 're-checked and failed: '

/** The model behind an agent: Claude in the cloud is Claude (spec/work_order.py MODEL_OF). */
const modelOf = (agent: string): string => (agent === 'claude-cloud' ? 'claude' : agent)

export function cardsNeedApproval(task: Task): boolean { /* cards-approval */ }

export function stage(task: Task): Stage | null {
  // no-work, then dropped, the three cards rules, then:
  // const counted: WorkStep[] = the steps after the last passed cards step (fresh-start)
  // const builder = the last standing build among counted (recheck)
  // then build, test (model), review, sent back, waiting for Ben, released, approved
}
```

## Out of scope
- Showing the stage, which `WorkOrderPanel.tsx` does.
- Which agent takes a role and how many tries it has left: that is the runner's `spec/work_order.py`.
- Build review rounds written before a new cards round: they still count.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import type { Stage } from './workTypes.ts'
=======
import type { Stage, WorkStep } from './workTypes.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
 * dropped, cards (a cards agent is named and no cards document exists, or the cards need approval), build (none passed since the last failed re-check), test (by a model other than the builder's), review, waiting for Ben, sent back, released, approved. */
=======
 * dropped, cards (a cards agent is named and no cards document exists, the latest cards were sent back, or the cards need approval), build (none passed since the last failed re-check), test (by a model other than the builder's), review, waiting for Ben, sent back, released, approved.
 * Only the steps after the last passed cards step count: a new cards round is a fresh start. */
>>>>>>> REPLACE
<<<<<<< SEARCH
  if ((work.roles.cards ?? '') !== '' && !work.documents.some((d) => d.type === 'cards')) return 'cards'
  if (cardsNeedApproval(task) && !approved(task, 'cards')) return 'cards'
  // A failed re-check undoes the builds before it.
  const undone = work.steps.map((s) => s.role === 'build' && s.result === 'failed' && (s.note ?? '').startsWith(RECHECK_FAILED)).lastIndexOf(true)
  const builder = work.steps.slice(undone + 1).filter((s) => s.role === 'build' && s.result === 'passed').at(-1)
=======
  if ((work.roles.cards ?? '') !== '' && !work.documents.some((d) => d.type === 'cards')) return 'cards'
  // Cards Ben sent back go back to the cards author, whoever wrote them ("Build queue: new cards give the builders fresh tries").
  const cards = latestRound(task, 'cards')
  if (cards !== undefined && decisionOn(task, cards)?.answer === 'send back') return 'cards'
  if (cardsNeedApproval(task) && !approved(task, 'cards')) return 'cards'
  const counted: WorkStep[] = work.steps.slice(work.steps.map((s) => s.role === 'cards' && s.result === 'passed').lastIndexOf(true) + 1)
  // A failed re-check undoes the builds before it.
  const undone = counted.map((s) => s.role === 'build' && s.result === 'failed' && (s.note ?? '').startsWith(RECHECK_FAILED)).lastIndexOf(true)
  const builder = counted.slice(undone + 1).filter((s) => s.role === 'build' && s.result === 'passed').at(-1)
>>>>>>> REPLACE
<<<<<<< SEARCH
  if (!work.steps.some((s) => s.role === 'test' && s.result === 'passed' && modelOf(s.agent) !== modelOf(builder.agent))) return 'test'
=======
  if (!counted.some((s) => s.role === 'test' && s.result === 'passed' && modelOf(s.agent) !== modelOf(builder.agent))) return 'test'
>>>>>>> REPLACE
```
