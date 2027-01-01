/** The words Planner shows for a work order: stages, roles, agents, steps, checks and cost
 * ("Planner: a work order on each task (roles, stage, agent per step, checks, cost)"). */
import type { AgentName, DocumentType, Role, Stage, WorkCheck, WorkCost, WorkOrder, WorkStep } from './workTypes.ts'

export const STAGE_NAMES: Record<Stage, string> = {
  cards: 'Writing the brief', build: 'Build', test: 'Test', review: 'Review', 'waiting for Ben': 'Waiting for you',
  'sent back': 'Sent back', approved: 'Approved', released: 'Released', dropped: 'Dropped',
}

export const ROLE_NAMES: Record<Role, string> = { cards: 'Writing the brief', build: 'Writing the code', test: 'Testing', fix: 'Fixing', review: 'Review' }

export const DOCUMENT_NAMES: Record<DocumentType, string> = { plan: 'Plan', cards: 'Cards', 'build review': 'Build review', walkthrough: 'Walkthrough', result: 'Result' }

const AGENT_NAMES: Record<string, string> = { claude: 'Claude', 'claude-cloud': 'Claude in the cloud', qwen: 'Qwen', gemini: 'Gemini' }

/** The agent's name as Planner shows it; a name Planner does not know shows as written. */
export function agentName(agent: AgentName): string {
  return AGENT_NAMES[agent] ?? agent
}

/** The model behind an agent: Claude in the cloud is Claude (spec/work_order.py MODEL_OF). */
export const modelOf = (agent: AgentName): string => (agent === 'claude-cloud' ? 'claude' : agent)

/** Who takes the role's next step on a started task, as the runner's agent_for picks it: the agent Start work set,
 * except that while Claude is running low Gemini takes a step Claude would, unless Gemini typed the code and the role
 * is testing, since the tester is never the builder's model ("Planner: a started task's agents move when Claude runs low").
 * Gemini cannot change files, so Claude types and fixes the code, once it is no longer running low. */
export function roleAgent(work: Pick<WorkOrder, 'roles' | 'steps'>, role: Role, claudeLow: boolean): AgentName {
  const own = work.roles[role] ?? ''
  if (role === 'build' || role === 'fix') return own === 'gemini' ? 'claude' : own
  if (!claudeLow || modelOf(own) !== 'claude') return own
  const builder = work.steps.filter((s) => s.role === 'build' && s.result === 'passed').at(-1)?.agent
  return role === 'test' && builder !== undefined && modelOf(builder) === 'gemini' ? own : 'gemini'
}

/** What follows an agent's name in the work order's roles while Claude is running low: that Gemini stands in, or that the step waits. */
export function lowNote(own: AgentName, next: AgentName, role: Role, claudeLow: boolean): string {
  if (!claudeLow) return ''
  if (next === 'gemini' && own !== 'gemini') return ', while Claude is running low'
  return (role === 'build' || role === 'fix') && modelOf(next) === 'claude' ? ', once it is no longer running low' : ''
}

/** The check the runner gives a task while its build or fix waits for Claude's limit (WAITING_FOR_CLAUDE in spec/work_order.py). */
const WAITING_FOR_CLAUDE = 'waiting for Claude'

/** Why the build or fix has not started, when it waits for Claude; undefined when it does not. */
export function waitingForClaude(work: Pick<WorkOrder, 'checks'>): string | undefined {
  return work.checks.find((c) => c.name === WAITING_FOR_CLAUDE)?.output
}

const count = (n: number, one: string): string => n.toLocaleString('en-GB') + ' ' + one + (n === 1 ? '' : 's')

/** For example `Writing the code: Qwen, passed, 2 attempts, 14 minutes`, then the Qwen and Claude tokens it spent when it records them,
 * with Claude's input, output and cache reads in brackets when the step has them, then `: ` and the note when there is one. */
const n = (v: number): string => v.toLocaleString('en-GB')
const claudeSplit = (s: WorkStep): string => (s.claudeInputTokens === undefined || s.claudeOutputTokens === undefined ? ''
  : ' (' + n(s.claudeInputTokens) + ' in, ' + n(s.claudeOutputTokens) + ' out, ' + n(s.claudeCacheReadTokens ?? 0) + ' read from the cache)')

export function stepText(step: WorkStep): string {
  const tokens = (step.qwenTokens === undefined ? '' : ', ' + count(step.qwenTokens, 'Qwen token')) + (step.geminiTokens === undefined ? '' : ', ' + count(step.geminiTokens, 'Gemini token')) + (step.claudeTokens === undefined ? '' : ', ' + count(step.claudeTokens, 'Claude token') + claudeSplit(step))
  const text = ROLE_NAMES[step.role] + ': ' + agentName(step.agent) + ', ' + step.result + ', ' + count(step.attempts, 'attempt') + ', ' + count(step.minutes, 'minute') + tokens
  return step.note === undefined || step.note === '' ? text : text + ': ' + step.note
}

/** For example `vitest: passed`. */
export function checkText(check: WorkCheck): string {
  return check.name + ': ' + (check.passed ? 'passed' : 'failed')
}

/** For example `Claude 1,200 tokens, Gemini 300 tokens, Qwen 14 minutes`. */
export function costText(cost: WorkCost): string {
  return 'Claude ' + count(cost.claudeTokens, 'token') + ', Gemini ' + count(cost.geminiTokens, 'token') + ', Qwen ' + (cost.qwenTokens === undefined ? '' : count(cost.qwenTokens, 'token') + ' and ') + count(cost.qwenMinutes, 'minute')
}

/** A document's lines, as Ben reads and comments on them: its text split at each line break. */
export function documentLines(body: string): string[] {
  return body.split(/\r?\n/)
}
