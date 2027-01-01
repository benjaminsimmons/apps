/** What the build queue is working on, for App Builder's Waiting for you, worked out from each work order
 * ("App Builder: Waiting for you shows what is being worked on now"). */
import type { PlannerData, Task } from './types.ts'
import type { AgentName, Role, Stage, WorkOrder, WorkStep } from './workTypes.ts'
import { activeTasks } from './views.ts'
import { stage } from './stage.ts'
import { latestRound } from './decisions.ts'
import { toDecide } from './workWaiting.ts'
import { notOnTestYet } from './onTestSite.ts'
import { stoppedWhy } from './stoppedWork.ts'
import { agentsOf, claudeLow } from './agentSettings.ts'
import { agentName, roleAgent, ROLE_NAMES, waitingForClaude } from './workText.ts'

export interface UnderWay {
  task: Task
  /** The step the task is at and who has it, such as `Typing the code, by Qwen`. */
  now: string
  /** How its last step ended, or undefined before the first has finished. */
  last?: { text: string; at: string }
  /** When Start work was pressed, when the work order says. */
  startedAt?: string
  /** Why the step has not started, when something holds it. */
  held?: string
}

const ROLE_AT: Partial<Record<Stage, Role>> = { cards: 'cards', build: 'build', test: 'test', review: 'review', 'sent back': 'fix' }

/** The role the task needs now: once a fix has passed for the round sent back, the next is its review, as the runner's next_role has it. */
function roleNow(task: Task, now: Stage): Role | undefined {
  const fixes = (task.work?.steps ?? []).filter((s) => s.role === 'fix' && s.result === 'passed').length
  const round = latestRound(task, 'build review')?.round ?? 0
  return now === 'sent back' && fixes >= round ? 'review' : ROLE_AT[now]
}

/** Who has the role: its own agent, or the next on the Agents page that has not handed it on. */
function whoHas(data: PlannerData, work: WorkOrder, role: Role): AgentName {
  const steps = work.steps.filter((s) => s.role === role)
  const since = steps.slice(steps.map((s) => s.result === 'passed').lastIndexOf(true) + 1).filter((s) => s.at > (work.triedAgainAt ?? ''))
  const gone = new Set(since.filter((s) => s.result === 'handed off').map((s) => s.agent))
  const own = roleAgent(work, role, claudeLow(data))
  const ladder = agentsOf(data).roles[role]
  return own !== '' && !gone.has(own) ? own : ladder.find((a) => !gone.has(a)) ?? ladder[0]
}

const RESULT: Record<WorkStep['result'], string> = { passed: 'finished', failed: 'did not pass, so it is tried again', 'handed off': 'ran out of tries' }

/** Every open task with work that an agent or the runner has next, in Planner's usual order: none that waits for the
 * person, stopped, or is on the test site and approved. */
export function workUnderWay(data: PlannerData): UnderWay[] {
  return activeTasks(data).filter((t) => !t.done).flatMap((task): UnderWay[] => {
    const at = stage(task)
    const work = task.work
    if (work === undefined || at === null || stoppedWhy(task) !== undefined) return []
    const step = work.steps.at(-1)
    const last = step === undefined ? undefined : { text: ROLE_NAMES[step.role] + ', by ' + agentName(step.agent) + ', ' + RESULT[step.result], at: step.at }
    const shared = { task, last, startedAt: work.startedAt }
    const going = notOnTestYet(task)
    if (going !== undefined) return [{ ...shared, now: 'Going onto the test site', held: going }]
    const role = roleNow(task, at)
    if (role === undefined || toDecide(task) !== undefined) return []
    return [{ ...shared, now: ROLE_NAMES[role] + ', by ' + agentName(whoHas(data, work, role)), held: role === 'build' || role === 'fix' ? waitingForClaude(work) : undefined }]
  })
}
