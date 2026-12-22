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

## Out of scope
Working out the stage.

## Exact code
Tested in a scratch copy; the runner applies it.

```
/** Reads a task's work order and decisions from a file, keeping only the parts of the right shape, so a runner's
 * mistake never breaks Planner ("Planner: a work order on each task (roles, stage, agent per step, checks, cost)"). */
import type { Decision, DocumentType, LineComment, Role, WorkCheck, WorkDocument, WorkOrder, WorkStep } from './workTypes.ts'

type Raw = Record<string, unknown>
const isRaw = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v)
const isText = (v: unknown): v is string => typeof v === 'string'
const isCount = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0
const list = (v: unknown): Raw[] => (Array.isArray(v) ? v.filter(isRaw) : [])

export const ROLES: Role[] = ['cards', 'build', 'test', 'fix', 'review']
export const DOCUMENT_TYPES: DocumentType[] = ['plan', 'cards', 'build review', 'walkthrough', 'result']
const RESULTS: WorkStep['result'][] = ['passed', 'failed', 'handed off']
const ANSWERS: Decision['answer'][] = ['approve', 'send back', 'drop']

const isRole = (v: unknown): v is Role => ROLES.some((r) => r === v)
const isType = (v: unknown): v is DocumentType => DOCUMENT_TYPES.some((t) => t === v)
const isResult = (v: unknown): v is WorkStep['result'] => RESULTS.some((r) => r === v)
const isAnswer = (v: unknown): v is Decision['answer'] => ANSWERS.some((a) => a === v)

function readStep(s: Raw): WorkStep[] {
  if (!isRole(s.role) || !isText(s.agent) || !isResult(s.result) || !isText(s.at)) return []
  const step: WorkStep = { role: s.role, agent: s.agent, attempts: isCount(s.attempts) ? s.attempts : 0, minutes: isCount(s.minutes) ? s.minutes : 0, result: s.result, at: s.at }
  if (isText(s.note)) step.note = s.note
  return [step]
}

function readCheck(c: Raw): WorkCheck[] {
  if (!isText(c.name) || typeof c.passed !== 'boolean' || !isText(c.at)) return []
  const check: WorkCheck = { name: c.name, passed: c.passed, at: c.at }
  if (isText(c.output)) check.output = c.output
  return [check]
}

function readDocument(d: Raw): WorkDocument[] {
  if (!isType(d.type) || !isCount(d.round) || !isText(d.body) || !isText(d.submittedAt) || !isText(d.by)) return []
  return [{ type: d.type, round: d.round, body: d.body, submittedAt: d.submittedAt, by: d.by }]
}

/** The work order as written, or undefined when `v` is not one. Unknown roles and steps, checks or documents of the wrong shape are left out. */
export function readWork(v: unknown): WorkOrder | undefined {
  if (!isRaw(v)) return undefined
  const roles = Object.fromEntries(Object.entries(isRaw(v.roles) ? v.roles : {}).filter(([r, a]) => isRole(r) && isText(a)))
  const cost = isRaw(v.cost) ? v.cost : {}
  const work: WorkOrder = {
    roles,
    steps: list(v.steps).flatMap(readStep),
    checks: list(v.checks).flatMap(readCheck),
    cost: { claudeTokens: isCount(cost.claudeTokens) ? cost.claudeTokens : 0, geminiTokens: isCount(cost.geminiTokens) ? cost.geminiTokens : 0, qwenMinutes: isCount(cost.qwenMinutes) ? cost.qwenMinutes : 0 },
    documents: list(v.documents).flatMap(readDocument),
  }
  if (v.touchesSavedData === true) work.touchesSavedData = true
  return work
}

function readComment(c: Raw): LineComment[] {
  return isCount(c.line) && isText(c.text) && isText(c.comment) ? [{ line: c.line, text: c.text, comment: c.comment }] : []
}

/** The decisions as written, or undefined when there are none of the right shape. */
export function readDecisions(v: unknown): Decision[] | undefined {
  const decisions = list(v).flatMap((d): Decision[] => {
    if (!isType(d.documentType) || !isCount(d.round) || !isAnswer(d.answer) || !isText(d.fingerprint) || !isText(d.at)) return []
    const decision: Decision = { documentType: d.documentType, round: d.round, answer: d.answer, fingerprint: d.fingerprint, at: d.at }
    if (Array.isArray(d.comments)) decision.comments = list(d.comments).flatMap(readComment)
    return [decision]
  })
  return decisions.length === 0 ? undefined : decisions
}
```
