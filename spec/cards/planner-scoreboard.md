# planner scoreboard.ts

**File:** `src/planner/scoreboard.ts`
**Tests:** `tests/planner-scoreboard.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/workTypes.ts`, `src/planner/workShape.ts`

## Purpose
The agent scoreboard on the Agents page: per agent and role, this month's passes, tries and tokens, worked out from the work orders' steps, the same records the runner log holds, since Planner cannot read a file on the Mac ("Planner: an agent scoreboard and monthly cost per role from the runners' logs").

## Interface
```ts
import type { PlannerData } from './types.ts'
import type { AgentName, Role } from './workTypes.ts'
export interface ScoreRow { role: Role, agent: AgentName, passes: number, tries: number, tokens: number }
export function scoreboard(data: PlannerData, now: Date): ScoreRow[]
```

## Rules
- **month**: one row per role and agent with a step dated in the same local month as `now`; `passes` counts its steps that passed, `tries` adds up their attempts with each step counting at least one, and `tokens` adds up their `claudeTokens` and `qwenTokens`. Rows are in `ROLES` order, then by agent name.
- **none**: deleted tasks, tasks with no work order and steps from other months give no rows; a step whose `at` is not a time is left out.

## Out of scope
Showing the rows (`AgentsPage.tsx`).

## Exact code
Tested in a scratch copy; the runner applies it.

```
/** The agent scoreboard on the Agents page: per agent and role, this month's passes, tries and tokens, worked out from
 * the work orders' steps, the same records the runner log holds ("Planner: an agent scoreboard and monthly cost per
 * role from the runners' logs"). */
import type { PlannerData } from './types.ts'
import type { AgentName, Role } from './workTypes.ts'
import { ROLES } from './workShape.ts'

export interface ScoreRow {
  role: Role
  agent: AgentName
  /** Steps that passed. */
  passes: number
  /** Attempts across every step, each step counting at least one. */
  tries: number
  /** Claude and Qwen tokens the steps recorded. */
  tokens: number
}

const month = (d: Date): string => String(d.getFullYear()) + '-' + String(d.getMonth() + 1)

/** One row per agent and role with a step this month (local time), in role order, then by agent; deleted tasks left out. */
export function scoreboard(data: PlannerData, now: Date): ScoreRow[] {
  const rows = new Map<string, ScoreRow>()
  for (const task of data.tasks) {
    if (task.deleted === true || task.work === undefined) continue
    for (const s of task.work.steps) {
      const at = new Date(s.at)
      if (Number.isNaN(at.getTime()) || month(at) !== month(now)) continue
      const key = s.role + ' ' + s.agent
      const row = rows.get(key) ?? { role: s.role, agent: s.agent, passes: 0, tries: 0, tokens: 0 }
      row.passes += s.result === 'passed' ? 1 : 0
      row.tries += Math.max(1, s.attempts)
      row.tokens += (s.claudeTokens ?? 0) + (s.qwenTokens ?? 0)
      rows.set(key, row)
    }
  }
  return [...rows.values()].sort((a, b) => ROLES.indexOf(a.role) - ROLES.indexOf(b.role) || a.agent.localeCompare(b.agent))
}
```
