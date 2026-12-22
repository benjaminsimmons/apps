# planner workText.ts

**File:** `src/planner/workText.ts`
**Tests:** `tests/planner-workText.test.ts`
**Depends on:** `src/planner/workTypes.ts`

## Purpose
The words Planner shows for a work order: stages, roles, agents, steps, checks and cost ("Planner: a work order on each task (roles, stage, agent per step, checks, cost)").

## Interface
```ts
import type { AgentName, DocumentType, Role, Stage, WorkCheck, WorkCost, WorkStep } from './workTypes.ts'
export const STAGE_NAMES: Record<Stage, string>
export const ROLE_NAMES: Record<Role, string>
export const DOCUMENT_NAMES: Record<DocumentType, string>
export function agentName(agent: AgentName): string
export function stepText(step: WorkStep): string
export function checkText(check: WorkCheck): string
export function costText(cost: WorkCost): string
export function documentLines(body: string): string[]
```

## Rules
- **agents**: `claude` is `Claude`, `claude-cloud` `Claude in the cloud`, `qwen` `Qwen`, `gemini` `Gemini`; any other name shows as written.
- **step**: for example `Typing the code: Qwen, passed, 2 attempts, 14 minutes`, then `: ` and the note when there is one; one attempt and one minute are singular. Roles are `Cards and tests`, `Typing the code`, `Testing`, `Fixing`, `Review`.
- **check-cost-stage**: a check is `vitest: passed` or `e2e: failed`; the cost is `Claude 1,200 tokens, Gemini 300 tokens, Qwen 14 minutes`; `STAGE_NAMES['waiting for Ben']` is `Waiting for Ben`.

- **lines** ("Planner: approve or send back from Waiting for Ben"): `documentLines(body)` is the text split at each line break (`\n` or `\r\n`), so Ben reads and comments on it line by line.
## Out of scope
Layout, which `WorkOrderPanel.tsx` does.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
  return 'Claude ' + count(cost.claudeTokens, 'token') + ', Gemini ' + count(cost.geminiTokens, 'token') + ', Qwen ' + count(cost.qwenMinutes, 'minute')
}
=======
  return 'Claude ' + count(cost.claudeTokens, 'token') + ', Gemini ' + count(cost.geminiTokens, 'token') + ', Qwen ' + count(cost.qwenMinutes, 'minute')
}

/** A document's lines, as Ben reads and comments on them: its text split at each line break. */
export function documentLines(body: string): string[] {
  return body.split(/\r?\n/)
}
>>>>>>> REPLACE
```
