# planner agentActions.ts

**File:** `src/planner/agentActions.ts`
**Tests:** `tests/planner-agentActions.test.ts`
**Depends on:** `src/planner/usePlanner.ts`, `src/planner/workTypes.ts`, `src/planner/agentSettings.ts`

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
  claudeMonthlyCap(cap: number | null): boolean
}
export function agentActions(run: (change: Change, replaceUnreadable?: boolean) => boolean): AgentActions
```

## Rules
- **each**: `setRoleAgents` sets that role's ladder with each agent once; `claudeRunningLow`, `pauseWork` and `waitingLimit` set their one setting; `claudeMonthlyCap(null)` removes the cap. Each returns what `run` returns, so a refused change returns false.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { Change } from './usePlanner.ts'
import type { AgentName, Role } from './workTypes.ts'
import { setAgents } from './agentSettings.ts'

export interface AgentActions {
  /** Sets the agents for a role, in the order they are tried ("Planner: an Agents page with who does each role, and a Claude running low switch"). */
  setRoleAgents(role: Role, agents: AgentName[]): boolean
  /** Switches Claude running low on or off. */
  claudeRunningLow(on: boolean): boolean
  /** Pauses all new work, or lets it start again. */
  pauseWork(on: boolean): boolean
  /** Sets how many items may wait on Ben before new builds stop. */
  waitingLimit(limit: number): boolean
  /** Sets the monthly cap on Claude tokens; null for none. */
  claudeMonthlyCap(cap: number | null): boolean
}

/** The Agents page's actions. Each runs one change and says whether it was made. */
export function agentActions(run: (change: Change, replaceUnreadable?: boolean) => boolean): AgentActions {
  return {
    setRoleAgents(role, agents) {
      return run((data, now) => setAgents(data, { roles: { [role]: [...new Set(agents)] } as never }, now))
    },
    claudeRunningLow(on) {
      return run((data, now) => setAgents(data, { claudeRunningLow: on }, now))
    },
    pauseWork(on) {
      return run((data, now) => setAgents(data, { paused: on }, now))
    },
    waitingLimit(limit) {
      return run((data, now) => setAgents(data, { waitingLimit: limit }, now))
    },
    claudeMonthlyCap(cap) {
      return run((data, now) => setAgents(data, { claudeMonthlyCap: cap ?? undefined }, now))
    },
  }
}
```
