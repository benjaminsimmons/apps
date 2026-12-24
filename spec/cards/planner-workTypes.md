# planner workTypes.ts

**File:** `src/planner/workTypes.ts`
**Tests:** none
**Depends on:** none

## Purpose
The types of a task's work order and of Ben's decisions on its documents, as `spec/work-order.md` sets them out ("Planner: a work order on each task (roles, stage, agent per step, checks, cost)"). Types only.

## Interface
The types `AgentName`, `Role`, `WorkStep`, `WorkCheck`, `WorkCost`, `DocumentType`, `WorkDocument`, `WorkOrder`, `LineComment`, `Decision` and `Stage`, as in the exact code.

## Rules
- **shape**: the fields are those of `spec/work-order.md`; `WorkOrder` also has optional `touchesSavedData?: boolean` (the task changes saved data, so its cards need approval), and `AgentName` keeps any name as written.

- **step-tokens** ("Planner: an Agents page with who does each role, and a Claude running low switch"): `WorkStep` has an optional `claudeTokens?: number`, the Claude tokens that step spent.
- **agent-settings** ("Planner: an Agents page with who does each role, and a Claude running low switch"): `AgentSettings`, the Agents page's settings: `roles` (for each role the agents tried in order), `claudeRunningLow`, `paused`, `waitingLimit` and an optional `claudeUsageLimit`, the share of Claude's 5-hour or weekly limit, as a whole percentage, at which the runner counts Claude as running low ("Build queue: follow Claude's 5-hour and weekly limits, not a monthly cap"); `claudeRunningLow` moves every role Claude would take first to Gemini first.
- **started-at** ("Planner: start work on a task or a Focus plan from Planner"): `WorkOrder.startedAt?: string`, the ISO time Start work in Planner wrote the work order; left out of one a runner wrote.
- **qwen-tokens** ("Planner: show Qwen's tokens on a work order"): `WorkStep` has an optional `qwenTokens?: number` after `claudeTokens`, the Qwen tokens that step spent; `WorkCost` has an optional `qwenTokens?: number` after `qwenMinutes`, left out by work orders written before the runner counted them.
- **claude-split** ("Build queue: record input, output and cache-read tokens separately"): `WorkStep` has optional `claudeInputTokens`, `claudeOutputTokens` and `claudeCacheReadTokens` after `qwenTokens`; input (cache writes included) plus output make up `claudeTokens`, and cache reads are left out of it.

## Out of scope
Values and functions: `workShape.ts` reads these, `stage.ts` works out the stage.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
  /** The Qwen tokens this step spent, shown on the work order ("Planner: show Qwen's tokens on a work order"); left out for none. */
  qwenTokens?: number
}

=======
  /** The Qwen tokens this step spent, shown on the work order ("Planner: show Qwen's tokens on a work order"); left out for none. */
  qwenTokens?: number
  /** Claude's tokens apart ("Build queue: record input, output and cache-read tokens separately"): input, cache writes
   * included, and output make up claudeTokens; cache reads are kept apart and left out of it. Left out by older steps. */
  claudeInputTokens?: number
  claudeOutputTokens?: number
  claudeCacheReadTokens?: number
}

>>>>>>> REPLACE
```
