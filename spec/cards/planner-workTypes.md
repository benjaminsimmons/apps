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
- **agent-settings** ("Planner: an Agents page with who does each role, and a Claude running low switch"): `AgentSettings`, the Agents page's settings: `roles` (for each role the agents tried in order), `claudeRunningLow`, `paused`, `waitingLimit` and an optional `claudeMonthlyCap`.
- **started-at** ("Planner: start work on a task or a Focus plan from Planner"): `WorkOrder.startedAt?: string`, the ISO time Start work in Planner wrote the work order; left out of one a runner wrote.
## Out of scope
Values and functions: `workShape.ts` reads these, `stage.ts` works out the stage.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
  touchesSavedData?: boolean
}
=======
  touchesSavedData?: boolean
  /** An ISO time: when Start work in Planner wrote this work order ("Planner: start work on a task or a Focus plan from Planner");
   * left out of one a runner wrote. */
  startedAt?: string
}
>>>>>>> REPLACE
```
