/** The words Planner shows for a work order: stages, roles, agents, steps, checks and cost
 * ("Planner: a work order on each task (roles, stage, agent per step, checks, cost)"). */
import type { AgentName, DocumentType, Role, Stage, WorkCheck, WorkCost, WorkStep } from './workTypes.ts'

export const STAGE_NAMES: Record<Stage, string> = {
  cards: 'Cards and tests', build: 'Build', test: 'Test', review: 'Review', 'waiting for Ben': 'Waiting for you',
  'sent back': 'Sent back', approved: 'Approved', released: 'Released', dropped: 'Dropped',
}

export const ROLE_NAMES: Record<Role, string> = { cards: 'Cards and tests', build: 'Typing the code', test: 'Testing', fix: 'Fixing', review: 'Review' }

export const DOCUMENT_NAMES: Record<DocumentType, string> = { plan: 'Plan', cards: 'Cards', 'build review': 'Build review', walkthrough: 'Walkthrough', result: 'Result' }

const AGENT_NAMES: Record<string, string> = { claude: 'Claude', 'claude-cloud': 'Claude in the cloud', qwen: 'Qwen', gemini: 'Gemini' }

/** The agent's name as Planner shows it; a name Planner does not know shows as written. */
export function agentName(agent: AgentName): string {
  return AGENT_NAMES[agent] ?? agent
}

const count = (n: number, one: string): string => n.toLocaleString('en-GB') + ' ' + one + (n === 1 ? '' : 's')

/** For example `Typing the code: Qwen, passed, 2 attempts, 14 minutes`, then the Qwen and Claude tokens it spent when it records them, then `: ` and the note when there is one. */
export function stepText(step: WorkStep): string {
  const tokens = (step.qwenTokens === undefined ? '' : ', ' + count(step.qwenTokens, 'Qwen token')) + (step.claudeTokens === undefined ? '' : ', ' + count(step.claudeTokens, 'Claude token'))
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
