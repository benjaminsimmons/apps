# planner workShape.ts

**File:** `src/planner/workShape.ts`
**Tests:** `tests/planner-workShape.test.ts`
**Depends on:** `src/planner/workTypes.ts`

## Purpose
Reads a task's work order and decisions from a file, keeping only parts of the right shape, so a runner's mistake never breaks Planner ("Planner: a work order on each task (roles, stage, agent per step, checks, cost)").

## Interface
```ts
import type { Decision, DocumentType, Role, WorkOrder } from './workTypes.ts'
export const ROLES: Role[]                    // cards, build, test, fix, review
export const DOCUMENT_TYPES: DocumentType[]   // plan, cards, build review, walkthrough, result
export function readWork(v: unknown): WorkOrder | undefined
export function readDecisions(v: unknown): Decision[] | undefined
```

## Rules
- **work**: a work order of the right shape is read as written, `touchesSavedData` kept only when `true`.
- **wrong-parts**: roles that are not one of `ROLES` or whose agent is not text are left out; steps, checks and documents missing a field or with a wrong value are left out; missing cost numbers are 0; anything that is not an object is `undefined`.
- **decisions**: decisions of the right shape are kept, with only the comments of the right shape; when none is left the result is `undefined`.

- **step-tokens** ("Planner: an Agents page with who does each role, and a Claude running low switch"): a step's `claudeTokens` is kept when it is a count, as `attempts` is read.
- **started-at** ("Planner: start work on a task or a Focus plan from Planner"): `readWork` keeps `startedAt` when it is text; an older file without it opens as before.
- **qwen-tokens** ("Planner: show Qwen's tokens on a work order"): a step's `qwenTokens` and the cost's `qwenTokens` are kept when they are counts; otherwise left out.
- **claude-split** ("Build queue: record input, output and cache-read tokens separately"): a step's `claudeInputTokens`, `claudeOutputTokens` and `claudeCacheReadTokens` are kept when they are counts; otherwise left out, so an older step with only `claudeTokens` still reads.

## Out of scope
Working out the stage.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
  if (isCount(s.qwenTokens)) step.qwenTokens = s.qwenTokens
  return [step]
=======
  if (isCount(s.qwenTokens)) step.qwenTokens = s.qwenTokens
  if (isCount(s.claudeInputTokens)) step.claudeInputTokens = s.claudeInputTokens
  if (isCount(s.claudeOutputTokens)) step.claudeOutputTokens = s.claudeOutputTokens
  if (isCount(s.claudeCacheReadTokens)) step.claudeCacheReadTokens = s.claudeCacheReadTokens
  return [step]
>>>>>>> REPLACE
```
