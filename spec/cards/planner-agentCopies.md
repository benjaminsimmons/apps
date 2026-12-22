# planner agentCopies.ts

**File:** `src/planner/agentCopies.ts`
**Tests:** `tests/planner-agentCopies.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/workTypes.ts`, `src/planner/lists.ts`

## Purpose
Each agent's own copy of Planner's file, `planner-<agent>.json`, which Planner merges in as it merges Claude's; a copy never carries Ben's decisions or the agent settings ("Planner: merge a copy file per agent, not only Claude's").

## Interface
```ts
import type { PlannerData } from './types.ts'
import type { AgentName } from './workTypes.ts'
export const COPY_AGENTS: AgentName[]
export function copyFile(agent: AgentName): string
export function isCopyFile(name: string): boolean
export const COPY_ONLY: string
export function copyOnly(data: PlannerData): PlannerData
export function checkCopyOnly(data: PlannerData): void
export function keepDecisions(merged: PlannerData, mine: PlannerData): PlannerData
```

## Rules
- **names**: `COPY_AGENTS` is `['claude', 'qwen', 'gemini']` (Claude in the cloud cannot reach the files); `copyFile('qwen')` is `planner-qwen.json`; `isCopyFile` is true for a name ending with any agent's copy name, as Drive names start with the person's address.
- **copy-only**: `copyOnly` leaves out every task's `decisions` and the settings' `agents`, and keeps everything else as it was.
- **check**: `checkCopyOnly` throws a `PlannerError` with `COPY_ONLY` (`An agent's copy cannot hold the person's decisions or the agent settings: only Planner writes them, when the person presses a button.`) when any task has decisions or the settings have `agents`.
- **keep-decisions**: `keepDecisions` gives each merged task the decisions of the task with its id in `mine`, leaving the key out when that task has none or is not there.

- **waiting-for-you** ("Planner: name the waiting page for whoever uses Planner"): `COPY_ONLY` names "the person", never Ben: `An agent's copy cannot hold the person's decisions or the agent settings: only Planner writes them, when the person presses a button.`

- **no-coding-switch** ("Planner: a setting that turns on coding with AI"): `copyOnly` also leaves out `settings.codingWithAi`, so no agent's copy can switch Coding with AI on or off.
## Out of scope
Reading and writing the files, which `persist.ts` and `scripts/planner_edit.ts` do.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
/** The data as an agent's copy may hold it: no task's decisions, and no agent settings. */
=======
/** The data as an agent's copy may hold it: no task's decisions, no agent settings, and no Coding with AI switch. */
>>>>>>> REPLACE
<<<<<<< SEARCH
  delete settings.agents
  const tasks = data.tasks.map((t) => {
=======
  delete settings.agents
  delete settings.codingWithAi
  const tasks = data.tasks.map((t) => {
>>>>>>> REPLACE
```
