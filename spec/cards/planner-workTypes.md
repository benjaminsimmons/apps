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
## Out of scope
Values and functions: `workShape.ts` reads these, `stage.ts` works out the stage.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
  note?: string
}
=======
  note?: string
  /** The Claude tokens this step spent, so the Agents page's monthly cap counts each month's own tokens; left out for none. */
  claudeTokens?: number
}
>>>>>>> REPLACE
<<<<<<< SEARCH
export type Stage = 'cards' | 'build' | 'test' | 'review' | 'waiting for Ben' | 'sent back' | 'approved' | 'released' | 'dropped'
=======
export type Stage = 'cards' | 'build' | 'test' | 'review' | 'waiting for Ben' | 'sent back' | 'approved' | 'released' | 'dropped'

/** The Agents page's settings (Planner `settings.agents`), written by the app only, when Ben changes them
 * ("Planner: an Agents page with who does each role, and a Claude running low switch"). */
export interface AgentSettings {
  /** The agents for each role, in the order they are tried, cheapest first. */
  roles: Record<Role, AgentName[]>
  /** Moves fixing and card writing to Gemini first. */
  claudeRunningLow: boolean
  /** No new work starts. */
  paused: boolean
  /** No new build starts while this many items wait on Ben. */
  waitingLimit: number
  /** The Claude tokens a month after which Claude counts as running low; left out for none. */
  claudeMonthlyCap?: number
}
>>>>>>> REPLACE
```
