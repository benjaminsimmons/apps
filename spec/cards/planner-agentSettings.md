# planner agentSettings.ts

**File:** `src/planner/agentSettings.ts`
**Tests:** `tests/planner-agentSettings.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/workTypes.ts`, `src/planner/lists.ts`, `src/shared/records.ts`, `src/planner/workShape.ts`, `src/planner/workWaiting.ts`

## Purpose
The Agents page's settings ("Planner: an Agents page with who does each role, and a Claude running low switch"): who does each role, the Claude running low switch and its monthly cap, Pause and the waiting limit. They live in `settings.agents` of Ben's file, and the runners read them from there.

## Interface
```ts
import type { PlannerData } from './types.ts'
import type { AgentName, AgentSettings, Role } from './workTypes.ts'
export const DEFAULT_ROLES: Record<Role, AgentName[]>
export const AGENT_CHOICES: AgentName[]
export const DEFAULT_WAITING_LIMIT: number
export function readAgents(v: unknown): AgentSettings
export function agentsOf(data: PlannerData): AgentSettings
export function claudeTokensThisMonth(data: PlannerData, now: Date): number
export function claudeLow(data: PlannerData, now: Date): boolean
export function ladderInUse(data: PlannerData, role: Role, now: Date): AgentName[]
export function buildsStopped(data: PlannerData): string
export function setAgents(data: PlannerData, change: Partial<AgentSettings>, now: Date): PlannerData
```

## Rules
- **defaults**: `DEFAULT_ROLES` is the build queue runner's ladder (`spec/work_order.py`): cards claude, gemini; build qwen, claude; test gemini, qwen, claude; fix claude, gemini; review claude, gemini. `readAgents` fills every missing or wrong part from the defaults: a role's ladder keeps its non-blank names once each, in order, or is the default when none is left; the waiting limit is a whole number of at least 1 or 5; a cap is kept only when it is a number above 0.
- **change-agent**: `setAgents` merges `change` over the current settings (roles role by role) and stamps `settings.changed.agents` with `now`, or one millisecond after the time before when that is later, so the change wins a merge. A role with no agent throws `Choose at least one agent for each role.`; a waiting limit that is not a whole number from 1 to 99 throws `The waiting limit is a whole number from 1 to 99.`; `claudeMonthlyCap` given as `undefined` removes the cap.
- **running-low**: `ladderInUse` puts Gemini first for `fix` and `cards` while `claudeLow`, as the runner does; other roles are as set.
- **monthly-cap**: `claudeTokensThisMonth` adds the `claudeTokens` of every step of the live tasks dated this UTC month (a step without them counts 0), never a task's whole cost; `claudeLow` is true when the switch is on or the cap is set and reached.
- **stopped**: `buildsStopped` says `Paused: no new work starts until you press Resume.` while paused, `No new build starts: <n> items wait on you, and the limit is <limit>.` when `workWaiting` holds at least the limit, and `''` otherwise.

## Out of scope
The screen, which is `AgentsPage.tsx`; what the runners do with the settings.

## Exact code
Tested in a scratch copy; the runner applies it.

```
/** The Agents page's settings: who does each role, the Claude running low switch and its monthly cap, Pause and the waiting limit
 * ("Planner: an Agents page with who does each role, and a Claude running low switch"). The runners read them from Ben's file. */
import type { PlannerData } from './types.ts'
import type { AgentName, AgentSettings, Role } from './workTypes.ts'
import { PlannerError } from './lists.ts'
import { live } from '../shared/records.ts'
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
  if (typeof raw.claudeMonthlyCap === 'number' && raw.claudeMonthlyCap > 0) settings.claudeMonthlyCap = raw.claudeMonthlyCap
  return settings
}

/** The data's Agents settings. */
export function agentsOf(data: PlannerData): AgentSettings {
  return readAgents(data.settings.agents)
}

/** The Claude tokens spent this month (UTC): each live task's steps dated this month, by the tokens each step records. */
export function claudeTokensThisMonth(data: PlannerData, now: Date): number {
  const month = now.toISOString().slice(0, 7)
  return live(data.tasks).flatMap((t) => t.work?.steps ?? []).filter((s) => s.at.startsWith(month)).reduce((sum, s) => sum + (s.claudeTokens ?? 0), 0)
}

/** True when Ben has switched Claude running low on, or this month's Claude tokens have reached the cap. */
export function claudeLow(data: PlannerData, now: Date): boolean {
  const s = agentsOf(data)
  return s.claudeRunningLow || (s.claudeMonthlyCap !== undefined && claudeTokensThisMonth(data, now) >= s.claudeMonthlyCap)
}

/** The ladder in use for the role: with Claude low, fixing and card writing go to Gemini first, as the runner does it. */
export function ladderInUse(data: PlannerData, role: Role, now: Date): AgentName[] {
  const ladder = agentsOf(data).roles[role]
  return claudeLow(data, now) && (role === 'fix' || role === 'cards') ? ['gemini', ...ladder.filter((a) => a !== 'gemini')] : ladder
}

/** Why no new build starts, or '' when builds start as usual. */
export function buildsStopped(data: PlannerData): string {
  const s = agentsOf(data)
  if (s.paused) return 'Paused: no new work starts until you press Resume.'
  const waiting = workWaiting(data).length
  return waiting >= s.waitingLimit ? 'No new build starts: ' + waiting + ' items wait on you, and the limit is ' + s.waitingLimit + '.' : ''
}

/** The data with the Agents settings changed, and their change time stamped, later than the last, so the change wins a merge.
 * A ladder with no agent, a waiting limit that is not a whole number from 1 to 99, and a cap that is not a whole number above 0 are refused. */
export function setAgents(data: PlannerData, change: Partial<AgentSettings>, now: Date): PlannerData {
  const next: AgentSettings = { ...agentsOf(data), ...change, roles: { ...agentsOf(data).roles, ...change.roles } }
  if (ROLES.some((r) => next.roles[r].length === 0)) throw new PlannerError('Choose at least one agent for each role.')
  if (!Number.isInteger(next.waitingLimit) || next.waitingLimit < 1 || next.waitingLimit > 99) throw new PlannerError('The waiting limit is a whole number from 1 to 99.')
  if ('claudeMonthlyCap' in change && change.claudeMonthlyCap === undefined) delete next.claudeMonthlyCap
  else if (next.claudeMonthlyCap !== undefined && (!Number.isInteger(next.claudeMonthlyCap) || next.claudeMonthlyCap < 1)) throw new PlannerError('The monthly cap is a whole number of tokens above 0, or blank for none.')
  const was = Date.parse(data.settings.changed?.agents ?? '') || 0
  const changed = { ...data.settings.changed, agents: new Date(Math.max(now.getTime(), was + 1)).toISOString() }
  return { ...data, settings: { ...data.settings, agents: next, changed } }
}
```
