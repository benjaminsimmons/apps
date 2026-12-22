/** The Agents page's settings: who does each role, the Claude running low switch and Claude's usage limit, Pause and the waiting limit
 * ("Planner: an Agents page with who does each role, and a Claude running low switch"). The runners read them from Ben's file. */
import type { PlannerData } from './types.ts'
import type { AgentName, AgentSettings, Role } from './workTypes.ts'
import { PlannerError } from './lists.ts'
import { ROLES } from './workShape.ts'
import { workWaiting } from './workWaiting.ts'

/** The ladder for each role when the Agents page has set none, as the build queue runner has it (`spec/work_order.py`). */
export const DEFAULT_ROLES: Record<Role, AgentName[]> = {
  cards: ['claude', 'gemini'], build: ['qwen', 'claude'], test: ['gemini', 'qwen', 'claude'], fix: ['claude', 'gemini'], review: ['claude', 'gemini'],
}

/** The agents the page offers, cheapest first. */
export const AGENT_CHOICES: AgentName[] = ['qwen', 'gemini', 'claude', 'claude-cloud']

export const DEFAULT_WAITING_LIMIT = 5

type Raw = Record<string, unknown>
const isRaw = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v)
const isPercent = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 100

/** The settings as saved, every missing or wrong part filled from the defaults. */
export function readAgents(v: unknown): AgentSettings {
  const raw = isRaw(v) ? v : {}
  const roles = isRaw(raw.roles) ? raw.roles : {}
  const ladder = (r: Role): AgentName[] => {
    const named = Array.isArray(roles[r]) ? [...new Set((roles[r] as unknown[]).filter((a): a is string => typeof a === 'string' && a.trim() !== ''))] : []
    return named.length > 0 ? named : DEFAULT_ROLES[r]
  }
  const limit = raw.waitingLimit
  const settings: AgentSettings = {
    roles: Object.fromEntries(ROLES.map((r) => [r, ladder(r)])) as Record<Role, AgentName[]>,
    claudeRunningLow: raw.claudeRunningLow === true,
    paused: raw.paused === true,
    waitingLimit: typeof limit === 'number' && Number.isInteger(limit) && limit >= 1 ? limit : DEFAULT_WAITING_LIMIT,
  }
  if (isPercent(raw.claudeUsageLimit)) settings.claudeUsageLimit = raw.claudeUsageLimit
  return settings
}

/** The data's Agents settings. */
export function agentsOf(data: PlannerData): AgentSettings {
  return readAgents(data.settings.agents)
}

/** True when the person has switched Claude running low on. Claude's 5-hour and weekly use is read only by the runner, which
 * counts Claude as running low at the usage limit too ("Build queue: follow Claude's 5-hour and weekly limits, not a monthly cap"). */
export function claudeLow(data: PlannerData): boolean {
  return agentsOf(data).claudeRunningLow
}

/** The ladder in use for the role: with Claude low, a role Claude would take first goes to Gemini first, Claude in the cloud
 * included, as the runner's `agent_for` does it. */
export function ladderInUse(data: PlannerData, role: Role): AgentName[] {
  const ladder = agentsOf(data).roles[role]
  return claudeLow(data) && (ladder[0] === 'claude' || ladder[0] === 'claude-cloud') ? ['gemini', ...ladder.filter((a) => a !== 'gemini')] : ladder
}

/** Why no new build starts, or '' when builds start as usual. */
export function buildsStopped(data: PlannerData): string {
  const s = agentsOf(data)
  if (s.paused) return 'Paused: no new work starts until you press Resume.'
  const waiting = workWaiting(data).length
  return waiting >= s.waitingLimit ? 'No new build starts: ' + waiting + ' items wait on you, and the limit is ' + s.waitingLimit + '.' : ''
}

/** The data with the Agents settings changed, and their change time stamped, later than the last, so the change wins a merge.
 * A ladder with no agent, a waiting limit that is not a whole number from 1 to 99, and a usage limit that is not a whole percentage from 1 to 100 are refused. */
export function setAgents(data: PlannerData, change: Partial<AgentSettings>, now: Date): PlannerData {
  const next: AgentSettings = { ...agentsOf(data), ...change, roles: { ...agentsOf(data).roles, ...change.roles } }
  if (ROLES.some((r) => next.roles[r].length === 0)) throw new PlannerError('Choose at least one agent for each role.')
  if (!Number.isInteger(next.waitingLimit) || next.waitingLimit < 1 || next.waitingLimit > 99) throw new PlannerError('The waiting limit is a whole number from 1 to 99.')
  if ('claudeUsageLimit' in change && change.claudeUsageLimit === undefined) delete next.claudeUsageLimit
  else if (next.claudeUsageLimit !== undefined && !isPercent(next.claudeUsageLimit)) throw new PlannerError('The usage limit is a whole percentage from 1 to 100, or blank for 80.')
  const was = Date.parse(data.settings.changed?.agents ?? '') || 0
  const changed = { ...data.settings.changed, agents: new Date(Math.max(now.getTime(), was + 1)).toISOString() }
  return { ...data, settings: { ...data.settings, agents: next, changed } }
}
