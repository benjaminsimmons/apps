/** Where a task's work stands, worked out from its work order and Ben's decisions only; never stored
 * ("Planner: a work order on each task (roles, stage, agent per step, checks, cost)"). */
import type { Task } from './types.ts'
import type { Stage } from './workTypes.ts'
import { approved, decisionOn, latestRound } from './decisions.ts'

/** A build step's note when a passed build failed a trust check run later, as spec/work_order.py writes it. */
const RECHECK_FAILED = 're-checked and failed: '

/** The model behind an agent: Claude in the cloud is Claude, so it never tests Claude's build (spec/work_order.py MODEL_OF). */
const modelOf = (agent: string): string => (agent === 'claude-cloud' ? 'claude' : agent)

/** True when the task's cards need Ben's approval before the build: Gemini writes or wrote them, or the task changes saved data. */
export function cardsNeedApproval(task: Task): boolean {
  const work = task.work
  if (work === undefined) return false
  return work.touchesSavedData === true || work.roles.cards === 'gemini' || work.documents.some((d) => d.type === 'cards' && d.by === 'gemini')
}

/** The task's stage, or null when it has no work order. The first that applies, in this order:
 * dropped, cards (a cards agent is named and no cards document exists, or the cards need approval), build (none passed since the last failed re-check), test (by a model other than the builder's), review, waiting for Ben, sent back, released, approved. */
export function stage(task: Task): Stage | null {
  const work = task.work
  if (work === undefined) return null
  if ((task.decisions ?? []).some((d) => d.answer === 'drop')) return 'dropped'
  // A cards agent named on the work order writes the cards first, as the runner's spec/work_order.py does.
  if ((work.roles.cards ?? '') !== '' && !work.documents.some((d) => d.type === 'cards')) return 'cards'
  if (cardsNeedApproval(task) && !approved(task, 'cards')) return 'cards'
  // A failed re-check undoes the builds before it.
  const undone = work.steps.map((s) => s.role === 'build' && s.result === 'failed' && (s.note ?? '').startsWith(RECHECK_FAILED)).lastIndexOf(true)
  const builder = work.steps.slice(undone + 1).filter((s) => s.role === 'build' && s.result === 'passed').at(-1)
  if (builder === undefined) return 'build'
  if (!work.steps.some((s) => s.role === 'test' && s.result === 'passed' && modelOf(s.agent) !== modelOf(builder.agent))) return 'test'
  const review = latestRound(task, 'build review')
  if (review === undefined) return 'review'
  const answer = decisionOn(task, review)
  if (answer?.answer === 'send back') return 'sent back'
  if (!approved(task, 'build review')) return 'waiting for Ben'
  return work.checks.some((c) => c.name === 'released' && c.passed) ? 'released' : 'approved'
}
