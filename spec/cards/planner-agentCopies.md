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
- **check**: `checkCopyOnly` throws a `PlannerError` with `COPY_ONLY` (`An agent's copy cannot hold Ben's decisions or the agent settings: only Planner writes them, when Ben presses a button.`) when any task has decisions or the settings have `agents`.
- **keep-decisions**: `keepDecisions` gives each merged task the decisions of the task with its id in `mine`, leaving the key out when that task has none or is not there.

## Out of scope
Reading and writing the files, which `persist.ts` and `scripts/planner_edit.ts` do.

## Exact code
Tested in a scratch copy; the runner applies it.

```
/** Each agent's own copy of Planner's file, planner-<agent>.json, which Planner merges in as it merges Claude's.
 * A copy never carries Ben's decisions or the agent settings ("Planner: merge a copy file per agent, not only Claude's"). */
import type { PlannerData, Settings, Task } from './types.ts'
import type { AgentName } from './workTypes.ts'
import { PlannerError } from './lists.ts'

/** The agents that keep a copy, in the order Settings shows them. Claude in the cloud cannot reach the files, so it has none. */
export const COPY_AGENTS: AgentName[] = ['claude', 'qwen', 'gemini']

/** The name of the agent's copy, for example `planner-qwen.json`. */
export function copyFile(agent: AgentName): string {
  return 'planner-' + agent + '.json'
}

/** True when `name` ends with the name of an agent's copy, as it does in Drive, where the file name starts with the person's address. */
export function isCopyFile(name: string): boolean {
  return COPY_AGENTS.some((a) => name.endsWith(copyFile(a)))
}

export const COPY_ONLY = 'An agent\'s copy cannot hold Ben\'s decisions or the agent settings: only Planner writes them, when Ben presses a button.'

type WithAgents = Settings & { agents?: unknown }

/** The data as an agent's copy may hold it: no task's decisions, and no agent settings. */
export function copyOnly(data: PlannerData): PlannerData {
  const settings: WithAgents = { ...data.settings }
  delete settings.agents
  const tasks = data.tasks.map((t) => {
    if (t.decisions === undefined) return t
    const task: Task = { ...t }
    delete task.decisions
    return task
  })
  return { ...data, tasks, settings }
}

/** Throws COPY_ONLY when the data holds any decision or agent settings, which an agent's copy never may. */
export function checkCopyOnly(data: PlannerData): void {
  if ((data.settings as WithAgents).agents !== undefined || data.tasks.some((t) => t.decisions !== undefined)) throw new PlannerError(COPY_ONLY)
}

/** The merged data with each task's decisions exactly as in `mine`, the person's own file. */
export function keepDecisions(merged: PlannerData, mine: PlannerData): PlannerData {
  const own = new Map(mine.tasks.map((t) => [t.id, t.decisions]))
  return {
    ...merged,
    tasks: merged.tasks.map((t) => {
      const decisions = own.get(t.id)
      if (decisions === t.decisions) return t
      const task: Task = { ...t, decisions }
      if (decisions === undefined) delete task.decisions
      return task
    }),
  }
}
```
