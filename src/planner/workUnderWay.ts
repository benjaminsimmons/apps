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
import { agentsOf, canDo, claudeLow } from './agentSettings.ts'
import { isDevTask } from './codingSetting.ts'
import { outOfQueue } from './outOfQueue.ts'
import { agentName, modelOf, roleAgent, ROLE_NAMES, waitingForClaude } from './workText.ts'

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

/** A build step's note when the card's own tests stopped it, as spec/work_steps.py writes it: the cards are written again. */
const BACK_TO_CARDS = 'back to the cards: '

/** The role the task needs now, as the runner's next_role has it: once a fix has passed for the round sent back, its test and then its review. */
function roleNow(task: Task, work: WorkOrder, now: Stage): Role | undefined {
  const last = work.steps.at(-1)
  if (now === 'build' && last?.result === 'failed' && (last.note ?? '').startsWith(BACK_TO_CARDS)) return 'cards'
  const fixes = work.steps.filter((s) => s.role === 'fix' && s.result === 'passed').length
  const round = latestRound(task, 'build review')?.round ?? 0
  if (now !== 'sent back' || fixes < round) return ROLE_AT[now]
  return after(work.steps, passed('fix')).some(passed('test')) ? 'review' : 'test'
}

const after = (steps: WorkStep[], last: (s: WorkStep) => boolean): WorkStep[] => steps.slice(steps.map(last).lastIndexOf(true) + 1)
const passed = (role: Role) => (s: WorkStep): boolean => s.role === role && s.result === 'passed'

/** Who has the role, as the runner's agent_for picks it: its own agent, or the next on the Agents page that has not
 * handed it on since the last new cards or Try again; the tester is never the model that built it, or that last fixed it. */
function whoHas(data: PlannerData, work: WorkOrder, role: Role): AgentName {
  const counted = role === 'cards' ? work.steps : after(work.steps, passed('cards'))
  const since = after(counted.filter((s) => s.role === role), passed(role)).filter((s) => s.at > (work.triedAgainAt ?? ''))
  const gone = new Set(since.filter((s) => s.result === 'handed off').map((s) => s.agent))
  const builder = role === 'test' ? counted.filter((s) => passed('build')(s) || passed('fix')(s)).at(-1)?.agent : undefined
  const ladder = agentsOf(data).roles[role]
  const free = (agents: AgentName[]) => agents.filter((a) => a !== '' && !gone.has(a) && (builder === undefined || modelOf(a) !== modelOf(builder)))
  const can = free([roleAgent(work, role, claudeLow(data)), ...ladder])
  const first = can[0] ?? ladder[0]
  return claudeLow(data) && modelOf(first) === 'claude' && canDo('gemini', role) ? free(['gemini'])[0] ?? first : first
}

const RESULT: Record<WorkStep['result'], string> = { passed: 'finished', failed: 'did not pass, so it is tried again', 'handed off': 'ran out of tries' }

/** Every open task in a development area with work that an agent or the runner has next, in Planner's usual order: none that waits for the
 * person, stopped, was taken out of the queue, or is on the test site and approved. */
export function workUnderWay(data: PlannerData): UnderWay[] {
  return activeTasks(data).filter((t) => !t.done && !outOfQueue(t) && isDevTask(data, t)).flatMap((task): UnderWay[] => {
    const at = stage(task)
    const work = task.work
    if (work === undefined || at === null || stoppedWhy(task) !== undefined) return []
    const step = work.steps.at(-1)
    const last = step === undefined ? undefined : { text: ROLE_NAMES[step.role] + ', by ' + agentName(step.agent) + ', ' + RESULT[step.result], at: step.at }
    const shared = { task, last, startedAt: work.startedAt }
    const going = notOnTestYet(task)
    if (going !== undefined) return [{ ...shared, now: 'Going onto the test site', held: going }]
    const role = roleNow(task, work, at)
    if (role === undefined || toDecide(task) !== undefined) return []
    return [{ ...shared, now: ROLE_NAMES[role] + ', by ' + agentName(whoHas(data, work, role)), held: role === 'build' || role === 'fix' ? waitingForClaude(work) : undefined }]
  })
}
