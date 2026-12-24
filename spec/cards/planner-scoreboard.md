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
<<<<<<< SEARCH
  /** Claude and Qwen tokens the steps recorded. */
=======
  /** Claude, Gemini and Qwen tokens the steps recorded. */
>>>>>>> REPLACE
<<<<<<< SEARCH
      row.tokens += (s.claudeTokens ?? 0) + (s.qwenTokens ?? 0)
=======
      row.tokens += (s.claudeTokens ?? 0) + (s.geminiTokens ?? 0) + (s.qwenTokens ?? 0)
>>>>>>> REPLACE
```
