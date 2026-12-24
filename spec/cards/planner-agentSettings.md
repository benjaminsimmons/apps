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
export const DAY_SHARE: number
export function localDate(now: Date): string
export function weekDay(now: Date): number
export function dayAllowance(data: PlannerData, now: Date): { percent: number, day: number, set: boolean }
```

## Rules
- **defaults**: `DEFAULT_ROLES` is the build queue runner's ladder (`spec/work_order.py`): cards claude, gemini; build qwen, claude; test gemini, qwen, claude; fix claude, gemini; review claude, gemini. `readAgents` fills every missing or wrong part from the defaults: a role's ladder keeps its non-blank names once each, in order, or is the default when none is left; the waiting limit is a whole number of at least 1 or 5; `claudeUsageLimit` is kept only when it is a whole number from 1 to 100, and anything else, a monthly cap included, is dropped.
- **change-agent**: `setAgents` merges `change` over the current settings (roles role by role) and stamps `settings.changed.agents` with `now`, or one millisecond after the time before when that is later, so the change wins a merge. A role with no agent throws `Choose at least one agent for each role.`; a waiting limit that is not a whole number from 1 to 99 throws `The waiting limit is a whole number from 1 to 99.`; a `claudeUsageLimit` that is not a whole number from 1 to 100 throws `The usage limit is a whole percentage from 1 to 100, or blank for 80.`, and given as `undefined` removes it.
- **running-low** ("Build queue: follow Claude's 5-hour and weekly limits, not a monthly cap"): while `claudeLow`, `ladderInUse` puts Gemini first, once, for any role whose ladder starts with `claude` or `claude-cloud`, as the runner's `agent_for` does; other roles are as set.
- **usage-limit** ("Build queue: follow Claude's 5-hour and weekly limits, not a monthly cap"): `claudeLow` is true only when the Claude running low switch is on: Claude's 5-hour and weekly use is read by the runner alone, which also counts Claude as running low at `claudeUsageLimit` (80 when left out). There is no monthly cap.
- **stopped**: `buildsStopped` says `Paused: no new work starts until you press Resume.` while paused, `No new build starts: <n> items wait on you, and the limit is <limit>.` when `workWaiting` holds at least the limit, and `''` otherwise.
- **day-allowance** ("Planner: allow Claude a share of its weekly limit each day"): `claudeDayAllowance` `{ date, percent }` is kept when `date` is YYYY-MM-DD and `percent` a whole number from 1 to 100; `setAgents` deletes it when the change sets it to undefined and refuses one that is not valid. `DAY_SHARE` is 14; `localDate` is the local YYYY-MM-DD; `weekDay` is 1 on Wednesday to 7 on Tuesday, in local time; `dayAllowance` is the set percent when its date is today, else `weekDay` times `DAY_SHARE`, with the day and whether it was set. The cases are in `spec/fixtures/day-allowance-cases.json`, which the runner is tested against too.

## Out of scope
The screen, which is `AgentsPage.tsx`; what the runners do with the settings.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH

/** The settings as saved, every missing or wrong part filled from the defaults. */
=======

const isDayAllowance = (v: unknown): v is { date: string, percent: number } =>
  isRaw(v) && typeof v.date === 'string' && /^\d{4}-\d\d-\d\d$/.test(v.date) && isPercent(v.percent)

/** The settings as saved, every missing or wrong part filled from the defaults. */
>>>>>>> REPLACE
<<<<<<< SEARCH
  if (isPercent(raw.claudeUsageLimit)) settings.claudeUsageLimit = raw.claudeUsageLimit
  return settings
=======
  if (isPercent(raw.claudeUsageLimit)) settings.claudeUsageLimit = raw.claudeUsageLimit
  if (isDayAllowance(raw.claudeDayAllowance)) settings.claudeDayAllowance = { date: raw.claudeDayAllowance.date, percent: raw.claudeDayAllowance.percent }
  return settings
>>>>>>> REPLACE
<<<<<<< SEARCH
  else if (next.claudeUsageLimit !== undefined && !isPercent(next.claudeUsageLimit)) throw new PlannerError('The usage limit is a whole percentage from 1 to 100, or blank for 80.')
  const was = Date.parse(data.settings.changed?.agents ?? '') || 0
=======
  else if (next.claudeUsageLimit !== undefined && !isPercent(next.claudeUsageLimit)) throw new PlannerError('The usage limit is a whole percentage from 1 to 100, or blank for 80.')
  if ('claudeDayAllowance' in change && change.claudeDayAllowance === undefined) delete next.claudeDayAllowance
  else if (next.claudeDayAllowance !== undefined && !isDayAllowance(next.claudeDayAllowance)) throw new PlannerError('Today\'s allowance is a whole percentage from 1 to 100, or blank for the default.')
  const was = Date.parse(data.settings.changed?.agents ?? '') || 0
>>>>>>> REPLACE
<<<<<<< SEARCH
  return { ...data, settings: { ...data.settings, agents: next, changed } }
}
=======
  return { ...data, settings: { ...data.settings, agents: next, changed } }
}

/** Each day of the week may use this much more of Claude's weekly limit, as a percentage. */
export const DAY_SHARE = 14

/** The local date as YYYY-MM-DD. */
export function localDate(now: Date): string {
  const pad = (n: number): string => String(n).padStart(2, '0')
  return String(now.getFullYear()) + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate())
}

/** The day of Claude's week, 1 to 7, in local time: Wednesday, the day its weekly limit resets, is day 1. */
export function weekDay(now: Date): number {
  return ((now.getDay() - 3 + 7) % 7) + 1
}

/** How much of Claude's weekly limit Claude may have used by tonight: the figure the person set for today, else the day of
 * the week times DAY_SHARE ("Planner: allow Claude a share of its weekly limit each day"). The runner counts the day from
 * the weekly reset itself, so before the reset on a Wednesday it is still day 7 there. */
export function dayAllowance(data: PlannerData, now: Date): { percent: number, day: number, set: boolean } {
  const own = agentsOf(data).claudeDayAllowance
  const day = weekDay(now)
  return own !== undefined && own.date === localDate(now) ? { percent: own.percent, day, set: true } : { percent: day * DAY_SHARE, day, set: false }
}
>>>>>>> REPLACE
```
