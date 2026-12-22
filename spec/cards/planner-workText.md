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
```

## Rules
- **agents**: `claude` is `Claude`, `claude-cloud` `Claude in the cloud`, `qwen` `Qwen`, `gemini` `Gemini`; any other name shows as written.
- **step**: for example `Typing the code: Qwen, passed, 2 attempts, 14 minutes`, then `: ` and the note when there is one; one attempt and one minute are singular. Roles are `Cards and tests`, `Typing the code`, `Testing`, `Fixing`, `Review`.
- **check-cost-stage**: a check is `vitest: passed` or `e2e: failed`; the cost is `Claude 1,200 tokens, Gemini 300 tokens, Qwen 14 minutes`; `STAGE_NAMES['waiting for Ben']` is `Waiting for Ben`.

## Out of scope
Layout, which `WorkOrderPanel.tsx` does.

## Exact code
Tested in a scratch copy; the runner applies it.

```
/** The words Planner shows for a work order: stages, roles, agents, steps, checks and cost
 * ("Planner: a work order on each task (roles, stage, agent per step, checks, cost)"). */
import type { AgentName, DocumentType, Role, Stage, WorkCheck, WorkCost, WorkStep } from './workTypes.ts'

export const STAGE_NAMES: Record<Stage, string> = {
  cards: 'Cards and tests', build: 'Build', test: 'Test', review: 'Review', 'waiting for Ben': 'Waiting for Ben',
  'sent back': 'Sent back', approved: 'Approved', released: 'Released', dropped: 'Dropped',
}

export const ROLE_NAMES: Record<Role, string> = { cards: 'Cards and tests', build: 'Typing the code', test: 'Testing', fix: 'Fixing', review: 'Review' }

export const DOCUMENT_NAMES: Record<DocumentType, string> = { plan: 'Plan', cards: 'Cards', 'build review': 'Build review', walkthrough: 'Walkthrough', result: 'Result' }

const AGENT_NAMES: Record<string, string> = { claude: 'Claude', 'claude-cloud': 'Claude in the cloud', qwen: 'Qwen', gemini: 'Gemini' }

/** The agent's name as Planner shows it; a name Planner does not know shows as written. */
export function agentName(agent: AgentName): string {
  return AGENT_NAMES[agent] ?? agent
}

const count = (n: number, one: string): string => n.toLocaleString('en-GB') + ' ' + one + (n === 1 ? '' : 's')

/** For example `Typing the code: Qwen, passed, 2 attempts, 14 minutes`, then `: ` and the note when there is one. */
export function stepText(step: WorkStep): string {
  const text = ROLE_NAMES[step.role] + ': ' + agentName(step.agent) + ', ' + step.result + ', ' + count(step.attempts, 'attempt') + ', ' + count(step.minutes, 'minute')
  return step.note === undefined || step.note === '' ? text : text + ': ' + step.note
}

/** For example `vitest: passed`. */
export function checkText(check: WorkCheck): string {
  return check.name + ': ' + (check.passed ? 'passed' : 'failed')
}

/** For example `Claude 1,200 tokens, Gemini 300 tokens, Qwen 14 minutes`. */
export function costText(cost: WorkCost): string {
  return 'Claude ' + count(cost.claudeTokens, 'token') + ', Gemini ' + count(cost.geminiTokens, 'token') + ', Qwen ' + count(cost.qwenMinutes, 'minute')
}
```
