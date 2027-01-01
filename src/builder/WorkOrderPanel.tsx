/** A task's work order in Task details: its stage, who does each role, the steps taken, the checks and the cost
 * ("Planner: a work order on each task (roles, stage, agent per step, checks, cost)"). Its latest cards open on the
 * review page from here, so cards that needed no approval can still be sent back ("Planner: send back cards that
 * needed no approval from the task's work order"). */
import type { JSX } from 'react'
import type { Task } from '../planner/types.ts'
import type { WorkDocument } from '../planner/workTypes.ts'
import { STOPPED, stoppedWhy } from '../planner/stoppedWork.ts'
import { stage } from '../planner/stage.ts'
import { notOnTestYet, stageText } from '../planner/onTestSite.ts'
import { decisionOn, latestRound } from '../planner/decisions.ts'
import { routeHash } from '../shared/router.ts'
import { DOCUMENT_TYPES, ROLES } from '../planner/workShape.ts'
import { hasMoved } from '../planner/finishedWork.ts'
import { documentName, isBrief } from '../planner/briefSummary.ts'
import { agentName, checkText, costText, lowNote, roleAgent, ROLE_NAMES, stepText, waitingForClaude } from '../planner/workText.ts'

export interface WorkOrderPanelProps {
  task: Task
  /** True while Claude is running low: a role Claude would take next shows Gemini, or that it waits, as the runner picks it. */
  claudeLow?: boolean
}

const ANSWERS = { approve: ': you approved it', 'send back': ': you sent it back', drop: ': you dropped it' }
const answerText = (task: Task, doc: WorkDocument): string => {
  const answer = decisionOn(task, doc)?.answer
  return answer === undefined ? '' : ANSWERS[answer]
}

/** The work order, read only; nothing when the task has none. */
export function WorkOrderPanel({ task, claudeLow = false }: WorkOrderPanelProps): JSX.Element | null {
  const work = task.work
  const now = stage(task)
  if (work === undefined || now === null) return null
  const roles = ROLES.filter((r) => work.roles[r] !== undefined)
  const cards = latestRound(task, 'cards')
  // A finished task's documents, whose text is in a file of its own and is read when one is opened.
  const kept = DOCUMENT_TYPES.flatMap((type) => latestRound(task, type) ?? []).filter((d) => d.body === '')
  const notYet = notOnTestYet(task)
  const waits = now === 'build' || now === 'sent back' ? waitingForClaude(work) : undefined
  const stopped = stoppedWhy(task)
  const checks = work.checks.filter((c) => c.name !== STOPPED && (c.output === undefined || c.output !== waitingForClaude(work)))
  return (
    <section className="work-order" aria-label="Work order">
      <h3>Work order</h3>
      <p className="work-stage">Stage: <strong>{stageText(task)}</strong></p>
      {notYet !== undefined && <p>{notYet}</p>}
      {!task.done && hasMoved(task) && <p>The text of its documents is not back in your file yet, so the agents wait. Keep App Builder or Planner open and connected; it comes back within about a minute.</p>}
      {stopped !== undefined && <p>Stopped. {stopped} Press Try again on <a href={routeHash({ app: 'builder', view: 'waiting' })}>Waiting for you</a>.</p>}
      {waits !== undefined && <p>{waits}</p>}
      {cards !== undefined && cards.body !== '' && <p><a href={routeHash({ app: 'builder', view: 'review', id: task.id, params: { doc: 'cards' } })}>Review the {isBrief(cards.body) ? 'brief' : 'cards'}, round {cards.round}: approve or send back</a></p>}
      {kept.length > 0 && <>
        <h4>Documents</h4>
        <ul className="work-documents">{kept.map((d) => <li key={d.type}><a href={routeHash({ app: 'builder', view: 'review', id: task.id, params: { doc: d.type } })}>{documentName(d)}, round {d.round}</a>{answerText(task, d)}</li>)}</ul>
      </>}
      <h4>Roles</h4>
      {roles.length === 0 ? <p>The Agents page defaults.</p> : (
        <dl className="work-roles">
          {roles.map((r) => {
            const next = roleAgent(work, r, claudeLow)
            return <div key={r}><dt>{ROLE_NAMES[r]}</dt><dd>{agentName(next) + lowNote(work.roles[r] ?? '', next, r, claudeLow)}</dd></div>
          })}
        </dl>
      )}
      <h4>Steps</h4>
      {work.steps.length === 0 ? <p>No steps yet.</p> : <ol className="work-steps">{work.steps.map((s, i) => <li key={i}>{stepText(s)}</li>)}</ol>}
      <h4>Checks</h4>
      {checks.length === 0 ? <p>No checks yet.</p> : <ul className="work-checks">{checks.map((c, i) => <li key={i}>{checkText(c)}</li>)}</ul>}
      <h4>Cost</h4>
      <p>{costText(work.cost)}</p>
    </section>
  )
}
