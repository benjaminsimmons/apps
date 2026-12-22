# planner workTypes.ts

**File:** `src/planner/workTypes.ts`
**Tests:** none
**Depends on:** none

## Purpose
The types of a task's work order and of Ben's decisions on its documents, as `spec/work-order.md` sets them out ("Planner: a work order on each task (roles, stage, agent per step, checks, cost)"). Types only.

## Interface
The types `AgentName`, `Role`, `WorkStep`, `WorkCheck`, `WorkCost`, `DocumentType`, `WorkDocument`, `WorkOrder`, `LineComment`, `Decision` and `Stage`, as in the exact code.

## Rules
- **shape**: the fields are those of `spec/work-order.md`; `WorkOrder` also has optional `touchesSavedData?: boolean` (the task changes saved data, so its cards need approval), and `AgentName` keeps any name as written.

## Out of scope
Values and functions: `workShape.ts` reads these, `stage.ts` works out the stage.

## Exact code
Tested in a scratch copy; the runner applies it.

```
/** The work order on a task, and Ben's decisions on its documents, as `spec/work-order.md` sets them out
 * ("Planner: a work order on each task (roles, stage, agent per step, checks, cost)"). Types only. */

/** Any adapter's name: agents are swappable, so a name this version does not know is kept. */
export type AgentName = 'qwen' | 'gemini' | 'claude' | 'claude-cloud' | (string & {})

/** The roles on a task: writing the cards and tests, building, testing, fixing and reviewing. */
export type Role = 'cards' | 'build' | 'test' | 'fix' | 'review'

/** One step a runner took, appended by the runner and never rewritten. */
export interface WorkStep {
  role: Role
  agent: AgentName
  attempts: number
  minutes: number
  result: 'passed' | 'failed' | 'handed off'
  /** An ISO time. */
  at: string
  note?: string
}

/** One check a runner ran, such as `tsc` or `released`. */
export interface WorkCheck {
  name: string
  passed: boolean
  output?: string
  at: string
}

/** What the task has cost so far. */
export interface WorkCost {
  claudeTokens: number
  geminiTokens: number
  qwenMinutes: number
}

/** The kinds of document an agent sends Ben, in the order the work makes them. */
export type DocumentType = 'plan' | 'cards' | 'build review' | 'walkthrough' | 'result'

/** A document an agent sent. A sent document is never edited: a correction is a new round. */
export interface WorkDocument {
  type: DocumentType
  round: number
  body: string
  submittedAt: string
  by: AgentName
}

/** The work order on a task, kept in its optional `work` field. */
export interface WorkOrder {
  /** Who does each role on this task; a role left out uses the Agents page default. */
  roles: Partial<Record<Role, AgentName>>
  steps: WorkStep[]
  checks: WorkCheck[]
  cost: WorkCost
  documents: WorkDocument[]
  /** True when the task changes saved data, so its cards need Ben's approval; left out when it does not. */
  touchesSavedData?: boolean
}

/** A comment Ben made on one line of a document: the line's number, 1 first, its text, and the comment. */
export interface LineComment {
  line: number
  text: string
  comment: string
}

/** Ben's answer on one round of a document, written by the app only, when he presses a button. */
export interface Decision {
  documentType: DocumentType
  round: number
  answer: 'approve' | 'send back' | 'drop'
  comments?: LineComment[]
  /** A short hash of the exact document body answered. */
  fingerprint: string
  at: string
}

/** Where a task's work stands, worked out from its work order and decisions and never stored. */
export type Stage = 'cards' | 'build' | 'test' | 'review' | 'waiting for Ben' | 'sent back' | 'approved' | 'released' | 'dropped'
```
