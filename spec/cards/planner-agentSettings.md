# planner agentSettings.ts

**File:** `src/planner/agentSettings.ts`
**Tests:** `tests/planner-agentSettings.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/workTypes.ts`, `src/planner/lists.ts`, `src/shared/records.ts`, `src/planner/workShape.ts`, `src/planner/workWaiting.ts`

## Purpose
The Agents page's settings ("Planner: an Agents page with who does each role, and a Claude running low switch"): who does each role, the Claude running low switch and Claude's usage limit, Pause and the waiting limit. They live in `settings.agents` of Ben's file, and the runners read them from there.

## Interface
```ts
import type { PlannerData } from './types.ts'
import type { AgentName, AgentSettings, Role } from './workTypes.ts'
export const DEFAULT_ROLES: Record<Role, AgentName[]>
export const AGENT_CHOICES: AgentName[]
export const DEFAULT_WAITING_LIMIT: number
export function readAgents(v: unknown): AgentSettings
export function agentsOf(data: PlannerData): AgentSettings
export function claudeLow(data: PlannerData): boolean
export function ladderInUse(data: PlannerData, role: Role): AgentName[]
export function buildsStopped(data: PlannerData): string
export function setAgents(data: PlannerData, change: Partial<AgentSettings>, now: Date): PlannerData
```

## Rules
- **defaults**: `DEFAULT_ROLES` is the build queue runner's ladder (`spec/work_order.py`): cards claude, gemini; build qwen, claude; test gemini, qwen, claude; fix claude, gemini; review claude, gemini. `readAgents` fills every missing or wrong part from the defaults: a role's ladder keeps its non-blank names once each, in order, or is the default when none is left; the waiting limit is a whole number of at least 1 or 5; `claudeUsageLimit` is kept only when it is a whole number from 1 to 100, and anything else, a monthly cap included, is dropped.
- **change-agent**: `setAgents` merges `change` over the current settings (roles role by role) and stamps `settings.changed.agents` with `now`, or one millisecond after the time before when that is later, so the change wins a merge. A role with no agent throws `Choose at least one agent for each role.`; a waiting limit that is not a whole number from 1 to 99 throws `The waiting limit is a whole number from 1 to 99.`; a `claudeUsageLimit` that is not a whole number from 1 to 100 throws `The usage limit is a whole percentage from 1 to 100, or blank for 80.`, and given as `undefined` removes it.
- **running-low** ("Build queue: follow Claude's 5-hour and weekly limits, not a monthly cap"): while `claudeLow`, `ladderInUse` puts Gemini first, once, for any role whose ladder starts with `claude` or `claude-cloud`, as the runner's `agent_for` does; other roles are as set.
- **usage-limit** ("Build queue: follow Claude's 5-hour and weekly limits, not a monthly cap"): `claudeLow` is true only when the Claude running low switch is on: Claude's 5-hour and weekly use is read by the runner alone, which also counts Claude as running low at `claudeUsageLimit` (80 when left out). There is no monthly cap.
- **stopped**: `buildsStopped` says `Paused: no new work starts until you press Resume.` while paused, `No new build starts: <n> items wait on you, and the limit is <limit>.` when `workWaiting` holds at least the limit, and `''` otherwise.

## Out of scope
The screen, which is `AgentsPage.tsx`; what the runners do with the settings.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
/** The Agents page's settings: who does each role, the Claude running low switch and its monthly cap, Pause and the waiting limit
=======
/** The Agents page's settings: who does each role, the Claude running low switch and Claude's usage limit, Pause and the waiting limit
>>>>>>> REPLACE
<<<<<<< SEARCH
import { PlannerError } from './lists.ts'
import { live } from '../shared/records.ts'
import { ROLES } from './workShape.ts'
=======
import { PlannerError } from './lists.ts'
import { ROLES } from './workShape.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
const isRaw = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v)

=======
const isRaw = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v)
const isPercent = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 100

>>>>>>> REPLACE
<<<<<<< SEARCH
  if (typeof raw.claudeMonthlyCap === 'number' && raw.claudeMonthlyCap > 0) settings.claudeMonthlyCap = raw.claudeMonthlyCap
=======
  if (isPercent(raw.claudeUsageLimit)) settings.claudeUsageLimit = raw.claudeUsageLimit
>>>>>>> REPLACE
<<<<<<< SEARCH
/** The Claude tokens spent this month (UTC): each live task's steps dated this month, by the tokens each step records. */
export function claudeTokensThisMonth(data: PlannerData, now: Date): number {
  const month = now.toISOString().slice(0, 7)
  return live(data.tasks).flatMap((t) => t.work?.steps ?? []).filter((s) => s.at.startsWith(month)).reduce((sum, s) => sum + (s.claudeTokens ?? 0), 0)
=======
/** True when the person has switched Claude running low on. Claude's 5-hour and weekly use is read only by the runner, which
 * counts Claude as running low at the usage limit too ("Build queue: follow Claude's 5-hour and weekly limits, not a monthly cap"). */
export function claudeLow(data: PlannerData): boolean {
  return agentsOf(data).claudeRunningLow
>>>>>>> REPLACE
<<<<<<< SEARCH
/** True when Ben has switched Claude running low on, or this month's Claude tokens have reached the cap. */
export function claudeLow(data: PlannerData, now: Date): boolean {
  const s = agentsOf(data)
  return s.claudeRunningLow || (s.claudeMonthlyCap !== undefined && claudeTokensThisMonth(data, now) >= s.claudeMonthlyCap)
}

/** The ladder in use for the role: with Claude low, fixing and card writing go to Gemini first, as the runner does it. */
export function ladderInUse(data: PlannerData, role: Role, now: Date): AgentName[] {
=======
/** The ladder in use for the role: with Claude low, a role Claude would take first goes to Gemini first, Claude in the cloud
 * included, as the runner's `agent_for` does it. */
export function ladderInUse(data: PlannerData, role: Role): AgentName[] {
>>>>>>> REPLACE
<<<<<<< SEARCH
  return claudeLow(data, now) && (role === 'fix' || role === 'cards') ? ['gemini', ...ladder.filter((a) => a !== 'gemini')] : ladder
=======
  return claudeLow(data) && (ladder[0] === 'claude' || ladder[0] === 'claude-cloud') ? ['gemini', ...ladder.filter((a) => a !== 'gemini')] : ladder
>>>>>>> REPLACE
<<<<<<< SEARCH
 * A ladder with no agent, a waiting limit that is not a whole number from 1 to 99, and a cap that is not a whole number above 0 are refused. */
=======
 * A ladder with no agent, a waiting limit that is not a whole number from 1 to 99, and a usage limit that is not a whole percentage from 1 to 100 are refused. */
>>>>>>> REPLACE
<<<<<<< SEARCH
  if ('claudeMonthlyCap' in change && change.claudeMonthlyCap === undefined) delete next.claudeMonthlyCap
  else if (next.claudeMonthlyCap !== undefined && (!Number.isInteger(next.claudeMonthlyCap) || next.claudeMonthlyCap < 1)) throw new PlannerError('The monthly cap is a whole number of tokens above 0, or blank for none.')
=======
  if ('claudeUsageLimit' in change && change.claudeUsageLimit === undefined) delete next.claudeUsageLimit
  else if (next.claudeUsageLimit !== undefined && !isPercent(next.claudeUsageLimit)) throw new PlannerError('The usage limit is a whole percentage from 1 to 100, or blank for 80.')
>>>>>>> REPLACE
```
