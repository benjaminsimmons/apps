/** The Agents page's settings: who does each role, the Claude running low switch and Claude's usage limit, Pause and the waiting limit
 * ("Planner: an Agents page with who does each role, and a Claude running low switch"). The runners read them from Ben's file. */
import type { PlannerData } from './types.ts'
import type { AgentName, AgentSettings, Role } from './workTypes.ts'
import { PlannerError } from './lists.ts'
import { ROLES } from './workShape.ts'
import { workWaiting } from './workWaiting.ts'

/** The ladder for each role when the Agents page has set none, as the build queue runner has it (`spec/work_order.py`). */
export const DEFAULT_ROLES: Record<Role, AgentName[]> = {
  cards: ['claude', 'gemini'], build: ['qwen', 'claude'], test: ['gemini', 'qwen', 'claude'], fix: ['claude'], review: ['claude', 'gemini'],
}

/** The agents the page offers, cheapest first. */
export const AGENT_CHOICES: AgentName[] = ['qwen', 'gemini', 'claude', 'claude-cloud']

/** True when the agent can do the role: Gemini only replies with text, so it never builds or fixes, as the runner's
 * `agent_for` has it ("Build queue: a build or fix never goes to an agent that cannot change files"). */
export function canDo(agent: AgentName, role: Role): boolean {
  return agent !== 'gemini' || (role !== 'build' && role !== 'fix')
}

export const DEFAULT_WAITING_LIMIT = 5

type Raw = Record<string, unknown>
const isRaw = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v)
const isPercent = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 100

const isDayAllowance = (v: unknown): v is { date: string, percent: number } =>
  isRaw(v) && typeof v.date === 'string' && /^\d{4}-\d\d-\d\d$/.test(v.date) && isPercent(v.percent)

/** The settings as saved, every missing or wrong part filled from the defaults. */
export function readAgents(v: unknown): AgentSettings {
  const raw = isRaw(v) ? v : {}
  const roles = isRaw(raw.roles) ? raw.roles : {}
  const ladder = (r: Role): AgentName[] => {
    const named = Array.isArray(roles[r]) ? [...new Set((roles[r] as unknown[]).filter((a): a is string => typeof a === 'string' && a.trim() !== '' && canDo(a, r)))] : []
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
  if (isDayAllowance(raw.claudeDayAllowance)) settings.claudeDayAllowance = { date: raw.claudeDayAllowance.date, percent: raw.claudeDayAllowance.percent }
  if (typeof raw.mainReleaseApprovedAt === 'string' && !Number.isNaN(Date.parse(raw.mainReleaseApprovedAt))) settings.mainReleaseApprovedAt = raw.mainReleaseApprovedAt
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
 * included, as the runner's `agent_for` does it. A build or fix goes to another agent that can change files first, and
 * otherwise waits for Claude. */
export function ladderInUse(data: PlannerData, role: Role): AgentName[] {
  const ladder = agentsOf(data).roles[role]
  const isClaude = (a: AgentName) => a === 'claude' || a === 'claude-cloud'
  if (!claudeLow(data) || !isClaude(ladder[0])) return ladder
  if (!canDo('gemini', role)) return [...ladder.filter((a) => !isClaude(a)), ...ladder.filter(isClaude)]
  return ['gemini', ...ladder.filter((a) => a !== 'gemini')]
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
  if ('claudeDayAllowance' in change && change.claudeDayAllowance === undefined) delete next.claudeDayAllowance
  else if (next.claudeDayAllowance !== undefined && !isDayAllowance(next.claudeDayAllowance)) throw new PlannerError('Today\'s allowance is a whole percentage from 1 to 100, or blank for the default.')
  const was = Date.parse(data.settings.changed?.agents ?? '') || 0
  const changed = { ...data.settings.changed, agents: new Date(Math.max(now.getTime(), was + 1)).toISOString() }
  return { ...data, settings: { ...data.settings, agents: next, changed } }
}

/** Each day of the week may use this much more of Claude's weekly limit, as a percentage. */
export const DAY_SHARE = 14

/** The local date as YYYY-MM-DD. */
export function localDate(now: Date): string {
  const pad = (n: number): string => String(n).padStart(2, '0')
  return String(now.getFullYear()) + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate())
}

const WEEK_MS = 7 * 86_400_000
/** One of the times Claude's weekly limit reset: every Wednesday at 05:00 UTC, 3 pm in Brisbane. */
const A_RESET = Date.UTC(2027, 0, 6, 5)

/** When Claude's weekly limit last reset. */
const lastReset = (now: Date): Date => new Date(A_RESET + Math.floor((now.getTime() - A_RESET) / WEEK_MS) * WEEK_MS)

/** The day of Claude's week, 1 to 7, counted in local days from its weekly reset, as the runner's `day_allowance` counts it
 * (spec/agents/claude_limits.py): on a Wednesday it is still day 7 until the reset, then day 1 ("Planner: on Wednesday
 * before the weekly reset, the Agents page shows day 1 where the runner counts day 7"). */
export function weekDay(now: Date): number {
  const midnight = (d: Date): number => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
  return Math.min((midnight(now) - midnight(lastReset(now))) / 86_400_000 + 1, 7)
}

/** The day and hour the week starts again, in local time, such as `Wednesday at 3 pm`. */
export function resetWords(now: Date): string {
  const at = lastReset(now)
  const day = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][at.getDay()] ?? ''
  const minutes = at.getMinutes() === 0 ? '' : ':' + String(at.getMinutes()).padStart(2, '0')
  return day + ' at ' + String(at.getHours() % 12 || 12) + minutes + (at.getHours() < 12 ? ' am' : ' pm')
}

/** How much of Claude's weekly limit Claude may have used by tonight: the figure the person set for today, else the day of
 * the week times DAY_SHARE ("Planner: allow Claude a share of its weekly limit each day"). */
export function dayAllowance(data: PlannerData, now: Date): { percent: number, day: number, set: boolean } {
  const own = agentsOf(data).claudeDayAllowance
  const day = weekDay(now)
  return own !== undefined && own.date === localDate(now) ? { percent: own.percent, day, set: true } : { percent: day * DAY_SHARE, day, set: false }
}
