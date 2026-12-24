# planner agentActions.ts

**File:** `src/planner/agentActions.ts`
**Tests:** `tests/planner-agentActions.test.ts`
**Depends on:** `src/planner/usePlanner.ts`, `src/planner/workTypes.ts`, `src/planner/agentSettings.ts`, `src/planner/codingSetting.ts`

## Purpose
The Agents page's actions ("Planner: an Agents page with who does each role, and a Claude running low switch"). Each runs one change through `setAgents` and says whether it was made.

## Interface
```ts
import type { Change } from './usePlanner.ts'
import type { AgentName, Role } from './workTypes.ts'
export interface AgentActions {
  setRoleAgents(role: Role, agents: AgentName[]): boolean
  claudeRunningLow(on: boolean): boolean
  pauseWork(on: boolean): boolean
  waitingLimit(limit: number): boolean
  claudeUsageLimit(percent: number | null): boolean
  claudeDayAllowance(percent: number | null): boolean
}
export function agentActions(run: (change: Change, replaceUnreadable?: boolean) => boolean): AgentActions
```

## Rules
- **each**: `setRoleAgents` sets that role's ladder with each agent once; `claudeRunningLow`, `pauseWork` and `waitingLimit` set their one setting; `claudeUsageLimit(null)` removes the usage limit, so the runner's 80% applies. Each returns what `run` returns, so a refused change returns false.

- **coding** ("Planner: a setting that turns on coding with AI"): `codingWithAi(on)` runs `setCoding(data, on, now)` (from `./codingSetting.ts`) and says whether it was made.
- **day-allowance** ("Planner: allow Claude a share of its weekly limit each day"): `claudeDayAllowance(percent)` saves `{ date: localDate(now), percent }`, or deletes it for null.
- **main-release** ("Build queue: work orders approved on the test site are queued for release to main, with one approval for the release"): `approveMainRelease()` saves `mainReleaseApprovedAt` as the change's time.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
  claudeDayAllowance(percent: number | null): boolean
  /** Switches Coding with AI on or off ("Planner: a setting that turns on coding with AI"). */
=======
  claudeDayAllowance(percent: number | null): boolean
  /** Approves releasing integration to main once ("Build queue: work orders approved on the test site are queued for release to main, with one approval for the release"). */
  approveMainRelease(): boolean
  /** Switches Coding with AI on or off ("Planner: a setting that turns on coding with AI"). */
>>>>>>> REPLACE
<<<<<<< SEARCH
    },
    codingWithAi(on) {
=======
    },
    approveMainRelease() {
      return run((data, now) => setAgents(data, { mainReleaseApprovedAt: now.toISOString() }, now))
    },
    codingWithAi(on) {
>>>>>>> REPLACE
```
