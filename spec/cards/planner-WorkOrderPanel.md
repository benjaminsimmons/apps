# planner WorkOrderPanel.tsx

**File:** `src/planner/WorkOrderPanel.tsx`
**Tests:** `tests/planner-WorkOrderPanel.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/stage.ts`, `src/planner/workShape.ts`, `src/planner/workText.ts`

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
- **empty**: with no roles set it says `The Agents page defaults.`; with no steps `No steps yet.`; with no checks `No checks yet.`

## Out of scope
Changing the work order: runners write it to their copies.

## Exact code
Tested in a scratch copy; the runner applies it.

```
/** A task's work order in Task details: its stage, who does each role, the steps taken, the checks and the cost
 * ("Planner: a work order on each task (roles, stage, agent per step, checks, cost)"). */
import type { JSX } from 'react'
import type { Task } from './types.ts'
import { stage } from './stage.ts'
import { ROLES } from './workShape.ts'
import { agentName, checkText, costText, ROLE_NAMES, STAGE_NAMES, stepText } from './workText.ts'

export interface WorkOrderPanelProps {
  task: Task
}

/** The work order, read only; nothing when the task has none. */
export function WorkOrderPanel({ task }: WorkOrderPanelProps): JSX.Element | null {
  const work = task.work
  const now = stage(task)
  if (work === undefined || now === null) return null
  const roles = ROLES.filter((r) => work.roles[r] !== undefined)
  return (
    <section className="work-order" aria-label="Work order">
      <h3>Work order</h3>
      <p className="work-stage">Stage: <strong>{STAGE_NAMES[now]}</strong></p>
      <h4>Roles</h4>
      {roles.length === 0 ? <p>The Agents page defaults.</p> : (
        <dl className="work-roles">
          {roles.map((r) => <div key={r}><dt>{ROLE_NAMES[r]}</dt><dd>{agentName(work.roles[r] ?? '')}</dd></div>)}
        </dl>
      )}
      <h4>Steps</h4>
      {work.steps.length === 0 ? <p>No steps yet.</p> : <ol className="work-steps">{work.steps.map((s, i) => <li key={i}>{stepText(s)}</li>)}</ol>}
      <h4>Checks</h4>
      {work.checks.length === 0 ? <p>No checks yet.</p> : <ul className="work-checks">{work.checks.map((c, i) => <li key={i}>{checkText(c)}</li>)}</ul>}
      <h4>Cost</h4>
      <p>{costText(work.cost)}</p>
    </section>
  )
}
```
