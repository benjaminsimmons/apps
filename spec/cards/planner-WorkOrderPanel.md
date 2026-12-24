# planner WorkOrderPanel.tsx

**File:** `src/planner/WorkOrderPanel.tsx`
**Tests:** `tests/planner-WorkOrderPanel.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/stage.ts`, `src/planner/onTestSite.ts`, `src/planner/decisions.ts`, `src/shared/router.ts`, `src/planner/workShape.ts`, `src/planner/workText.ts`

## Purpose
A task's work order in Task details: its stage, who does each role, the steps taken, the checks and the cost ("Planner: a work order on each task (roles, stage, agent per step, checks, cost)").

## Interface
```tsx
import type { JSX } from 'react'
import type { Task } from './types.ts'
export interface WorkOrderPanelProps { task: Task, claudeLow?: boolean }
export function WorkOrderPanel({ task, claudeLow = false }: WorkOrderPanelProps): JSX.Element | null
```

## Rules
- **none**: a task with no work order shows nothing.
- **shows**: `<section className="work-order" aria-label="Work order">` with `<h3>Work order</h3>`, `Stage: ` and the stage's name in `<strong>`, then under `<h4>` headings Roles (a `<dl>` of each role set, by `ROLE_NAMES`, and its agent by `agentName`), Steps (an `<ol>` of `stepText`), Checks (a `<ul>` of `checkText`) and Cost (`costText`).
- **cards**: when the work order has a cards document, a paragraph under the stage with a link to the review page for its latest round, `routeHash({ app: 'planner', view: 'review', id: task.id, params: { doc: 'cards' } })`, reading `Review the cards, round <n>: approve or send back`, whichever agent wrote them, so cards that needed no approval can still be sent back ("Planner: send back cards that needed no approval from the task's work order").
- **on-test** ("Planner: tell me a build is ready only once it is on the test site, and still ship one I approve early"): while `notOnTestYet(task)` gives a line, it shows in a paragraph under the stage, and a stage of `waiting for Ben` reads `Going onto the test site`.
- **no cards**: no link while there is no cards document.
- **running low**: with `claudeLow`, each role shows `roleAgent(work, role, true)`; when that is not the agent Start work set, `, while Claude is running low` follows its name ("Planner: a started task's agents move when Claude runs low").
- **empty**: with no roles set it says `The Agents page defaults.`; with no steps `No steps yet.`; with no checks `No checks yet.`

## Out of scope
Changing the work order: runners write it to their copies.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { stage } from './stage.ts'
import { latestRound } from './decisions.ts'
=======
import { stage } from './stage.ts'
import { notOnTestYet } from './onTestSite.ts'
import { latestRound } from './decisions.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
  const cards = latestRound(task, 'cards')
  return (
=======
  const cards = latestRound(task, 'cards')
  const notYet = notOnTestYet(task)
  return (
>>>>>>> REPLACE
<<<<<<< SEARCH
      <p className="work-stage">Stage: <strong>{STAGE_NAMES[now]}</strong></p>
=======
      <p className="work-stage">Stage: <strong>{now === 'waiting for Ben' && notYet !== undefined ? 'Going onto the test site' : STAGE_NAMES[now]}</strong></p>
      {notYet !== undefined && <p>{notYet}</p>}
>>>>>>> REPLACE
```
