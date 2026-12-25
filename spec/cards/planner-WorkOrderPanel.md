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
- **running low**: with `claudeLow`, each role shows `roleAgent(work, role, true)`; then `lowNote`: `, while Claude is running low` when Gemini stands in, or `, once it is no longer running low` for a build or fix that waits for Claude ("Planner: a started task's agents move when Claude runs low").
- **waits** ("Build queue: a build or fix never goes to an agent that cannot change files"): at the build or sent back stage, the text of `waitingForClaude(work)` shows in a paragraph under the stage; that check is never listed under Checks.
- **empty**: with no roles set it says `The Agents page defaults.`; with no steps `No steps yet.`; with no checks `No checks yet.`

## Out of scope
Changing the work order: runners write it to their copies.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { agentName, checkText, costText, roleAgent, ROLE_NAMES, STAGE_NAMES, stepText } from './workText.ts'
=======
import { agentName, checkText, costText, lowNote, roleAgent, ROLE_NAMES, STAGE_NAMES, stepText, waitingForClaude } from './workText.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
  /** True while Claude is running low: a role Claude would take next shows Gemini, as the runner picks it. */
=======
  /** True while Claude is running low: a role Claude would take next shows Gemini, or that it waits, as the runner picks it. */
>>>>>>> REPLACE
<<<<<<< SEARCH
  const notYet = notOnTestYet(task)
  return (
=======
  const notYet = notOnTestYet(task)
  const waits = now === 'build' || now === 'sent back' ? waitingForClaude(work) : undefined
  const checks = work.checks.filter((c) => c.output === undefined || c.output !== waitingForClaude(work))
  return (
>>>>>>> REPLACE
<<<<<<< SEARCH
      {notYet !== undefined && <p>{notYet}</p>}
      {cards !== undefined && <p><a href={routeHash({ app: 'planner', view: 'review', id: task.id, params: { doc: 'cards' } })}>Review the cards, round {cards.round}: approve or send back</a></p>}
=======
      {notYet !== undefined && <p>{notYet}</p>}
      {waits !== undefined && <p>{waits}</p>}
      {cards !== undefined && <p><a href={routeHash({ app: 'planner', view: 'review', id: task.id, params: { doc: 'cards' } })}>Review the cards, round {cards.round}: approve or send back</a></p>}
>>>>>>> REPLACE
<<<<<<< SEARCH
            return <div key={r}><dt>{ROLE_NAMES[r]}</dt><dd>{agentName(next) + (next === work.roles[r] ? '' : ', while Claude is running low')}</dd></div>
=======
            return <div key={r}><dt>{ROLE_NAMES[r]}</dt><dd>{agentName(next) + lowNote(work.roles[r] ?? '', next, r, claudeLow)}</dd></div>
>>>>>>> REPLACE
<<<<<<< SEARCH
      {work.checks.length === 0 ? <p>No checks yet.</p> : <ul className="work-checks">{work.checks.map((c, i) => <li key={i}>{checkText(c)}</li>)}</ul>}
=======
      {checks.length === 0 ? <p>No checks yet.</p> : <ul className="work-checks">{checks.map((c, i) => <li key={i}>{checkText(c)}</li>)}</ul>}
>>>>>>> REPLACE
```
