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
  if (isCount(s.claudeTokens)) step.claudeTokens = s.claudeTokens
  if (isCount(s.qwenTokens)) step.qwenTokens = s.qwenTokens
  if (isCount(s.geminiTokens)) step.geminiTokens = s.geminiTokens
  if (isCount(s.claudeInputTokens)) step.claudeInputTokens = s.claudeInputTokens
  if (isCount(s.claudeOutputTokens)) step.claudeOutputTokens = s.claudeOutputTokens
  if (isCount(s.claudeCacheReadTokens)) step.claudeCacheReadTokens = s.claudeCacheReadTokens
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
  const doc: WorkDocument = { type: d.type, round: d.round, body: d.body, submittedAt: d.submittedAt, by: d.by }
  if (d.body === '' && isRaw(d.moved) && isText(d.moved.fingerprint) && isText(d.moved.name) && isText(d.moved.taskId)) doc.moved = { fingerprint: d.moved.fingerprint, name: d.moved.name, taskId: d.moved.taskId }
  return [doc]
}

/** A finished task's document as its planner-finished-work-<task id>.json keeps it. */
export interface KeptDocument extends Omit<WorkDocument, 'moved'> {
  fingerprint: string
}

/** The documents in a planner-finished-work-<task id>.json, or null when `v` is not that file or any document in it cannot
 * be read: a file read in part would lose the rest when written again. */
export function readKept(v: unknown): KeptDocument[] | null {
  if (!isRaw(v) || v.version !== 1 || !Array.isArray(v.documents)) return null
  const kept = list(v.documents).flatMap((d) => (isText(d.fingerprint) ? readDocument(d).map((doc): KeptDocument => ({ ...doc, fingerprint: d.fingerprint as string })) : []))
  return kept.length === v.documents.length ? kept : null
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
  if (isCount(cost.qwenTokens)) work.cost.qwenTokens = cost.qwenTokens
  if (v.touchesSavedData === true) work.touchesSavedData = true
  if (isText(v.startedAt)) work.startedAt = v.startedAt
  if (isText(v.triedAgainAt)) work.triedAgainAt = v.triedAgainAt
  if (isRaw(v.queue) && typeof v.queue.out === 'boolean' && isText(v.queue.at)) work.queue = { out: v.queue.out, at: v.queue.at }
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
