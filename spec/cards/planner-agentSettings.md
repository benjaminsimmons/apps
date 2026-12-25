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
export function canDo(agent: AgentName, role: Role): boolean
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
- **defaults**: `DEFAULT_ROLES` is the build queue runner's ladder (`spec/work_order.py`): cards claude, gemini; build qwen, claude; test gemini, qwen, claude; fix claude; review claude, gemini. `readAgents` fills every missing or wrong part from the defaults: a role's ladder keeps its non-blank names once each, in order, or is the default when none is left; the waiting limit is a whole number of at least 1 or 5; `claudeUsageLimit` is kept only when it is a whole number from 1 to 100, and anything else, a monthly cap included, is dropped.
- **change-agent**: `setAgents` merges `change` over the current settings (roles role by role) and stamps `settings.changed.agents` with `now`, or one millisecond after the time before when that is later, so the change wins a merge. A role with no agent throws `Choose at least one agent for each role.`; a waiting limit that is not a whole number from 1 to 99 throws `The waiting limit is a whole number from 1 to 99.`; a `claudeUsageLimit` that is not a whole number from 1 to 100 throws `The usage limit is a whole percentage from 1 to 100, or blank for 80.`, and given as `undefined` removes it.
- **running-low** ("Build queue: follow Claude's 5-hour and weekly limits, not a monthly cap"): while `claudeLow`, `ladderInUse` puts Gemini first, once, for any role whose ladder starts with `claude` or `claude-cloud`, as the runner's `agent_for` does; other roles are as set.
- **can-do** ("Build queue: a build or fix never goes to an agent that cannot change files"): Gemini only replies with text, so `canDo('gemini', role)` is false for build and fix and true otherwise. `readAgents` leaves Gemini out of those two ladders, also in settings saved before; with nobody left, the default. While `claudeLow`, a build or fix ladder starting with Claude puts its other agents first and never Gemini, and with only Claude it stays as set, since the runner waits.
- **usage-limit** ("Build queue: follow Claude's 5-hour and weekly limits, not a monthly cap"): `claudeLow` is true only when the Claude running low switch is on: Claude's 5-hour and weekly use is read by the runner alone, which also counts Claude as running low at `claudeUsageLimit` (80 when left out). There is no monthly cap.
- **stopped**: `buildsStopped` says `Paused: no new work starts until you press Resume.` while paused, `No new build starts: <n> items wait on you, and the limit is <limit>.` when `workWaiting` holds at least the limit, and `''` otherwise.
- **day-allowance** ("Planner: allow Claude a share of its weekly limit each day"): `claudeDayAllowance` `{ date, percent }` is kept when `date` is YYYY-MM-DD and `percent` a whole number from 1 to 100; `setAgents` deletes it when the change sets it to undefined and refuses one that is not valid. `DAY_SHARE` is 14; `localDate` is the local YYYY-MM-DD; `weekDay` is 1 on Wednesday to 7 on Tuesday, in local time; `dayAllowance` is the set percent when its date is today, else `weekDay` times `DAY_SHARE`, with the day and whether it was set. The cases are in `spec/fixtures/day-allowance-cases.json`, which the runner is tested against too.
- **main-release** ("Build queue: work orders approved on the test site are queued for release to main, with one approval for the release"): `mainReleaseApprovedAt` is kept when it is a string that parses as a time, else left out.

## Out of scope
The screen, which is `AgentsPage.tsx`; what the runners do with the settings.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
  cards: ['claude', 'gemini'], build: ['qwen', 'claude'], test: ['gemini', 'qwen', 'claude'], fix: ['claude', 'gemini'], review: ['claude', 'gemini'],
=======
  cards: ['claude', 'gemini'], build: ['qwen', 'claude'], test: ['gemini', 'qwen', 'claude'], fix: ['claude'], review: ['claude', 'gemini'],
>>>>>>> REPLACE
<<<<<<< SEARCH
export const AGENT_CHOICES: AgentName[] = ['qwen', 'gemini', 'claude', 'claude-cloud']

=======
export const AGENT_CHOICES: AgentName[] = ['qwen', 'gemini', 'claude', 'claude-cloud']

/** True when the agent can do the role: Gemini only replies with text, so it never builds or fixes, as the runner's
 * `agent_for` has it ("Build queue: a build or fix never goes to an agent that cannot change files"). */
export function canDo(agent: AgentName, role: Role): boolean {
  return agent !== 'gemini' || (role !== 'build' && role !== 'fix')
}

>>>>>>> REPLACE
<<<<<<< SEARCH
    const named = Array.isArray(roles[r]) ? [...new Set((roles[r] as unknown[]).filter((a): a is string => typeof a === 'string' && a.trim() !== ''))] : []
=======
    const named = Array.isArray(roles[r]) ? [...new Set((roles[r] as unknown[]).filter((a): a is string => typeof a === 'string' && a.trim() !== '' && canDo(a, r)))] : []
>>>>>>> REPLACE
<<<<<<< SEARCH
 * included, as the runner's `agent_for` does it. */
=======
 * included, as the runner's `agent_for` does it. A build or fix goes to another agent that can change files first, and
 * otherwise waits for Claude. */
>>>>>>> REPLACE
<<<<<<< SEARCH
  return claudeLow(data) && (ladder[0] === 'claude' || ladder[0] === 'claude-cloud') ? ['gemini', ...ladder.filter((a) => a !== 'gemini')] : ladder
=======
  const isClaude = (a: AgentName) => a === 'claude' || a === 'claude-cloud'
  if (!claudeLow(data) || !isClaude(ladder[0])) return ladder
  if (!canDo('gemini', role)) return [...ladder.filter((a) => !isClaude(a)), ...ladder.filter(isClaude)]
  return ['gemini', ...ladder.filter((a) => a !== 'gemini')]
>>>>>>> REPLACE
```
