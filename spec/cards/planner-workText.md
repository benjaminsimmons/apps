# planner workText.ts

**File:** `src/planner/workText.ts`
**Tests:** `tests/planner-workText.test.ts`
**Depends on:** `src/planner/workTypes.ts`

## Purpose
The words Planner shows for a work order: stages, roles, agents, steps, checks and cost ("Planner: a work order on each task (roles, stage, agent per step, checks, cost)").

## Interface
```ts
import type { AgentName, DocumentType, Role, Stage, WorkCheck, WorkCost, WorkOrder, WorkStep } from './workTypes.ts'
export const STAGE_NAMES: Record<Stage, string>
export const ROLE_NAMES: Record<Role, string>
export const DOCUMENT_NAMES: Record<DocumentType, string>
export function agentName(agent: AgentName): string
export function roleAgent(work: Pick<WorkOrder, 'roles' | 'steps'>, role: Role, claudeLow: boolean): AgentName
export function stepText(step: WorkStep): string
export function checkText(check: WorkCheck): string
export function costText(cost: WorkCost): string
export function documentLines(body: string): string[]
```

## Rules
- **agents**: `claude` is `Claude`, `claude-cloud` `Claude in the cloud`, `qwen` `Qwen`, `gemini` `Gemini`; any other name shows as written.
- **step**: for example `Typing the code: Qwen, passed, 2 attempts, 14 minutes`, then `, 5,655 Qwen tokens` when the step has `qwenTokens` and `, 1,200 Claude tokens` when it has `claudeTokens` ("Planner: show Qwen's tokens on a work order"), then `: ` and the note when there is one; one attempt and one minute are singular. Roles are `Cards and tests`, `Typing the code`, `Testing`, `Fixing`, `Review`.
- **check-cost-stage**: a check is `vitest: passed` or `e2e: failed`; the cost is `Claude 1,200 tokens, Gemini 300 tokens, Qwen 14 minutes`, or `… Qwen 6,536 tokens and 14 minutes` when it has `qwenTokens` ("Planner: show Qwen's tokens on a work order"); `STAGE_NAMES['waiting for Ben']` is `Waiting for you`.

- **lines** ("Planner: approve or send back from Waiting for Ben"): `documentLines(body)` is the text split at each line break (`\n` or `\r\n`), so Ben reads and comments on it line by line.
- **waiting-for-you** ("Planner: name the waiting page for whoever uses Planner"): the stage `waiting for Ben` (the value the runner shares, unchanged) shows as "Waiting for you".

## Out of scope
Layout, which `WorkOrderPanel.tsx` does.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import type { AgentName, DocumentType, Role, Stage, WorkCheck, WorkCost, WorkStep } from './workTypes.ts'
=======
import type { AgentName, DocumentType, Role, Stage, WorkCheck, WorkCost, WorkOrder, WorkStep } from './workTypes.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
  return AGENT_NAMES[agent] ?? agent
}
=======
  return AGENT_NAMES[agent] ?? agent
}

const modelOf = (agent: AgentName): string => (agent === 'claude-cloud' ? 'claude' : agent)

/** Who takes the role's next step on a started task, as the runner's agent_for picks it: the agent Start work set,
 * except that while Claude is running low Gemini takes a step Claude would, unless Gemini typed the code and the role
 * is testing, since the tester is never the builder's model ("Planner: a started task's agents move when Claude runs low"). */
export function roleAgent(work: Pick<WorkOrder, 'roles' | 'steps'>, role: Role, claudeLow: boolean): AgentName {
  const own = work.roles[role] ?? ''
  if (!claudeLow || modelOf(own) !== 'claude') return own
  const builder = work.steps.filter((s) => s.role === 'build' && s.result === 'passed').at(-1)?.agent
  return role === 'test' && builder !== undefined && modelOf(builder) === 'gemini' ? own : 'gemini'
}
>>>>>>> REPLACE
```
