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
- **step**: for example `Typing the code: Qwen, passed, 2 attempts, 14 minutes`, then `, 5,655 Qwen tokens` when the step has `qwenTokens` and `, 1,200 Claude tokens` when it has `claudeTokens` ("Planner: show Qwen's tokens on a work order"), with ` (1,200 in, 300 out, 1,781,461 read from the cache)` after the Claude tokens when the step has `claudeInputTokens` and `claudeOutputTokens` ("Build queue: record input, output and cache-read tokens separately"), then `: ` and the note when there is one; one attempt and one minute are singular. Roles are `Cards and tests`, `Typing the code`, `Testing`, `Fixing`, `Review`.
- **check-cost-stage**: a check is `vitest: passed` or `e2e: failed`; the cost is `Claude 1,200 tokens, Gemini 300 tokens, Qwen 14 minutes`, or `… Qwen 6,536 tokens and 14 minutes` when it has `qwenTokens` ("Planner: show Qwen's tokens on a work order"); `STAGE_NAMES['waiting for Ben']` is `Waiting for you`.

- **lines** ("Planner: approve or send back from Waiting for Ben"): `documentLines(body)` is the text split at each line break (`\n` or `\r\n`), so Ben reads and comments on it line by line.
- **waiting-for-you** ("Planner: name the waiting page for whoever uses Planner"): the stage `waiting for Ben` (the value the runner shares, unchanged) shows as "Waiting for you".

## Out of scope
Layout, which `WorkOrderPanel.tsx` does.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
/** For example `Typing the code: Qwen, passed, 2 attempts, 14 minutes`, then the Qwen and Claude tokens it spent when it records them, then `: ` and the note when there is one. */
=======
/** For example `Typing the code: Qwen, passed, 2 attempts, 14 minutes`, then the Qwen and Claude tokens it spent when it records them,
 * with Claude's input, output and cache reads in brackets when the step has them, then `: ` and the note when there is one. */
const n = (v: number): string => v.toLocaleString('en-GB')
const claudeSplit = (s: WorkStep): string => (s.claudeInputTokens === undefined || s.claudeOutputTokens === undefined ? ''
  : ' (' + n(s.claudeInputTokens) + ' in, ' + n(s.claudeOutputTokens) + ' out, ' + n(s.claudeCacheReadTokens ?? 0) + ' read from the cache)')

>>>>>>> REPLACE
<<<<<<< SEARCH
  const tokens = (step.qwenTokens === undefined ? '' : ', ' + count(step.qwenTokens, 'Qwen token')) + (step.claudeTokens === undefined ? '' : ', ' + count(step.claudeTokens, 'Claude token'))
=======
  const tokens = (step.qwenTokens === undefined ? '' : ', ' + count(step.qwenTokens, 'Qwen token')) + (step.claudeTokens === undefined ? '' : ', ' + count(step.claudeTokens, 'Claude token') + claudeSplit(step))
>>>>>>> REPLACE
```
