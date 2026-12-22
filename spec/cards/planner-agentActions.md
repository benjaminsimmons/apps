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
}
export function agentActions(run: (change: Change, replaceUnreadable?: boolean) => boolean): AgentActions
```

## Rules
- **each**: `setRoleAgents` sets that role's ladder with each agent once; `claudeRunningLow`, `pauseWork` and `waitingLimit` set their one setting; `claudeUsageLimit(null)` removes the usage limit, so the runner's 80% applies. Each returns what `run` returns, so a refused change returns false.

- **coding** ("Planner: a setting that turns on coding with AI"): `codingWithAi(on)` runs `setCoding(data, on, now)` (from `./codingSetting.ts`) and says whether it was made.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
  /** Sets the monthly cap on Claude tokens; null for none. */
  claudeMonthlyCap(cap: number | null): boolean
=======
  /** Sets the share of Claude's 5-hour or weekly limit at which the runner counts Claude as running low; null for its 80%. */
  claudeUsageLimit(percent: number | null): boolean
>>>>>>> REPLACE
<<<<<<< SEARCH
    claudeMonthlyCap(cap) {
      return run((data, now) => setAgents(data, { claudeMonthlyCap: cap ?? undefined }, now))
=======
    claudeUsageLimit(percent) {
      return run((data, now) => setAgents(data, { claudeUsageLimit: percent ?? undefined }, now))
>>>>>>> REPLACE
```
