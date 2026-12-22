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
  claudeMonthlyCap(cap: number | null): boolean
}
export function agentActions(run: (change: Change, replaceUnreadable?: boolean) => boolean): AgentActions
```

## Rules
- **each**: `setRoleAgents` sets that role's ladder with each agent once; `claudeRunningLow`, `pauseWork` and `waitingLimit` set their one setting; `claudeMonthlyCap(null)` removes the cap. Each returns what `run` returns, so a refused change returns false.

- **coding** ("Planner: a setting that turns on coding with AI"): `codingWithAi(on)` runs `setCoding(data, on, now)` (from `./codingSetting.ts`) and says whether it was made.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { setAgents } from './agentSettings.ts'

=======
import { setAgents } from './agentSettings.ts'
import { setCoding } from './codingSetting.ts'

>>>>>>> REPLACE
<<<<<<< SEARCH
  claudeMonthlyCap(cap: number | null): boolean
}
=======
  claudeMonthlyCap(cap: number | null): boolean
  /** Switches Coding with AI on or off ("Planner: a setting that turns on coding with AI"). */
  codingWithAi(on: boolean): boolean
}
>>>>>>> REPLACE
<<<<<<< SEARCH
    },
  }
=======
    },
    codingWithAi(on) {
      return run((data, now) => setCoding(data, on, now))
    },
  }
>>>>>>> REPLACE
```
