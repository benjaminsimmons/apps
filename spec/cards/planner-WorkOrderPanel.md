# planner WorkOrderPanel.tsx

**File:** `src/planner/WorkOrderPanel.tsx`
**Tests:** `tests/planner-WorkOrderPanel.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/stage.ts`, `src/planner/decisions.ts`, `src/shared/router.ts`, `src/planner/workShape.ts`, `src/planner/workText.ts`

## Purpose
A task's work order in Task details: its stage, who does each role, the steps taken, the checks and the cost ("Planner: a work order on each task (roles, stage, agent per step, checks, cost)").

## Interface
```tsx
import type { JSX } from 'react'
import type { Task } from './types.ts'
export interface WorkOrderPanelProps { task: Task }
export function WorkOrderPanel({ task }: WorkOrderPanelProps): JSX.Element | null
```

## Rules
- **none**: a task with no work order shows nothing.
- **shows**: `<section className="work-order" aria-label="Work order">` with `<h3>Work order</h3>`, `Stage: ` and the stage's name in `<strong>`, then under `<h4>` headings Roles (a `<dl>` of each role set, by `ROLE_NAMES`, and its agent by `agentName`), Steps (an `<ol>` of `stepText`), Checks (a `<ul>` of `checkText`) and Cost (`costText`).
- **cards**: when the work order has a cards document, a paragraph under the stage with a link to the review page for its latest round, `routeHash({ app: 'planner', view: 'review', id: task.id, params: { doc: 'cards' } })`, reading `Review the cards, round <n>: approve or send back`, whichever agent wrote them, so cards that needed no approval can still be sent back ("Planner: send back cards that needed no approval from the task's work order").
- **no cards**: no link while there is no cards document.
- **empty**: with no roles set it says `The Agents page defaults.`; with no steps `No steps yet.`; with no checks `No checks yet.`

## Out of scope
Changing the work order: runners write it to their copies.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
 * ("Planner: a work order on each task (roles, stage, agent per step, checks, cost)"). */
=======
 * ("Planner: a work order on each task (roles, stage, agent per step, checks, cost)"). Its latest cards open on the
 * review page from here, so cards that needed no approval can still be sent back ("Planner: send back cards that
 * needed no approval from the task's work order"). */
>>>>>>> REPLACE
<<<<<<< SEARCH
import { stage } from './stage.ts'
import { ROLES } from './workShape.ts'
=======
import { stage } from './stage.ts'
import { latestRound } from './decisions.ts'
import { routeHash } from '../shared/router.ts'
import { ROLES } from './workShape.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
  const roles = ROLES.filter((r) => work.roles[r] !== undefined)
  return (
=======
  const roles = ROLES.filter((r) => work.roles[r] !== undefined)
  const cards = latestRound(task, 'cards')
  return (
>>>>>>> REPLACE
<<<<<<< SEARCH
      <p className="work-stage">Stage: <strong>{STAGE_NAMES[now]}</strong></p>
      <h4>Roles</h4>
=======
      <p className="work-stage">Stage: <strong>{STAGE_NAMES[now]}</strong></p>
      {cards !== undefined && <p><a href={routeHash({ app: 'planner', view: 'review', id: task.id, params: { doc: 'cards' } })}>Review the cards, round {cards.round}: approve or send back</a></p>}
      <h4>Roles</h4>
>>>>>>> REPLACE
```
