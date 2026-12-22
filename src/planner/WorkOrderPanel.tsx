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
