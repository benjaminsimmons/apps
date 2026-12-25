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
export function lowNote(own: AgentName, next: AgentName, role: Role, claudeLow: boolean): string
export function waitingForClaude(work: Pick<WorkOrder, 'checks'>): string | undefined
export function stepText(step: WorkStep): string
export function checkText(check: WorkCheck): string
export function costText(cost: WorkCost): string
export function documentLines(body: string): string[]
```

## Rules
- **agents**: `claude` is `Claude`, `claude-cloud` `Claude in the cloud`, `qwen` `Qwen`, `gemini` `Gemini`; any other name shows as written.
- **step**: for example `Typing the code: Qwen, passed, 2 attempts, 14 minutes`, then `, 5,655 Qwen tokens` when the step has `qwenTokens` and `, 1,200 Claude tokens` when it has `claudeTokens` ("Planner: show Qwen's tokens on a work order"), with ` (1,200 in, 300 out, 1,781,461 read from the cache)` after the Claude tokens when the step has `claudeInputTokens` and `claudeOutputTokens` ("Build queue: record input, output and cache-read tokens separately"), then `: ` and the note when there is one; one attempt and one minute are singular. Roles are `Cards and tests`, `Typing the code`, `Testing`, `Fixing`, `Review`.
- **check-cost-stage**: a check is `vitest: passed` or `e2e: failed`; the cost is `Claude 1,200 tokens, Gemini 300 tokens, Qwen 14 minutes`, or `… Qwen 6,536 tokens and 14 minutes` when it has `qwenTokens` ("Planner: show Qwen's tokens on a work order"); `STAGE_NAMES['waiting for Ben']` is `Waiting for you`.

- **lines** ("Planner: approve or send back from Waiting for Ben"): `documentLines(body)` is the text split at each line break (`\n` or `\r\n`), so Ben reads and comments on it line by line.
- **waiting-for-you** ("Planner: name the waiting page for whoever uses Planner"): the stage `waiting for Ben` (the value the runner shares, unchanged) shows as "Waiting for you".
- **waits** ("Build queue: a build or fix never goes to an agent that cannot change files"): for build and fix `roleAgent` is the task's own agent, or Claude in place of Gemini. `lowNote` is `, while Claude is running low` when Gemini stands in, `, once it is no longer running low` for a build or fix by Claude while it is low, else empty. `waitingForClaude` is the output of the check named `waiting for Claude`, which the runner writes (`spec/work_order.py`), or undefined.

## Out of scope
Layout, which `WorkOrderPanel.tsx` does.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
 * is testing, since the tester is never the builder's model ("Planner: a started task's agents move when Claude runs low"). */
=======
 * is testing, since the tester is never the builder's model ("Planner: a started task's agents move when Claude runs low").
 * Gemini cannot change files, so Claude types and fixes the code, once it is no longer running low. */
>>>>>>> REPLACE
<<<<<<< SEARCH
  const own = work.roles[role] ?? ''
  if (!claudeLow || modelOf(own) !== 'claude') return own
=======
  const own = work.roles[role] ?? ''
  if (role === 'build' || role === 'fix') return own === 'gemini' ? 'claude' : own
  if (!claudeLow || modelOf(own) !== 'claude') return own
>>>>>>> REPLACE
<<<<<<< SEARCH
  return role === 'test' && builder !== undefined && modelOf(builder) === 'gemini' ? own : 'gemini'
}
=======
  return role === 'test' && builder !== undefined && modelOf(builder) === 'gemini' ? own : 'gemini'
}

/** What follows an agent's name in the work order's roles while Claude is running low: that Gemini stands in, or that the step waits. */
export function lowNote(own: AgentName, next: AgentName, role: Role, claudeLow: boolean): string {
  if (!claudeLow) return ''
  if (next === 'gemini' && own !== 'gemini') return ', while Claude is running low'
  return (role === 'build' || role === 'fix') && modelOf(next) === 'claude' ? ', once it is no longer running low' : ''
}

/** The check the runner gives a task while its build or fix waits for Claude's limit (WAITING_FOR_CLAUDE in spec/work_order.py). */
const WAITING_FOR_CLAUDE = 'waiting for Claude'

/** Why the build or fix has not started, when it waits for Claude; undefined when it does not. */
export function waitingForClaude(work: Pick<WorkOrder, 'checks'>): string | undefined {
  return work.checks.find((c) => c.name === WAITING_FOR_CLAUDE)?.output
}
>>>>>>> REPLACE
```
