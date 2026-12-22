# planner decisions.ts

**File:** `src/planner/decisions.ts`
**Tests:** `tests/planner-decisions.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/workTypes.ts`, `src/planner/workShape.ts`

## Purpose
Ben's decisions on a task's documents: which round is current, and whether an approval of it holds, tied to the exact text approved ("Planner: a work order on each task (roles, stage, agent per step, checks, cost)").

## Interface
```ts
import type { Task } from './types.ts'
import type { Decision, DocumentType, LineComment, WorkDocument } from './workTypes.ts'
export function fingerprint(body: string): string
export function decisionFor(doc: WorkDocument, answer: Decision['answer'], now: Date, comments?: LineComment[]): Decision
export function latestRound(task: Task, type: DocumentType): WorkDocument | undefined
export function decisionOn(task: Task, doc: WorkDocument): Decision | undefined
export function approved(task: Task, type: DocumentType): boolean
```

## Rules
- **rounds**: `latestRound` is the document of that type with the highest round (the later one when two share it); `decisionOn` is the last decision in `task.decisions` on that type and round.
- **fingerprint** ("Planner: documents in rounds, each approval tied to the exact text"): `fingerprint(body)` is a 53-bit cyrb53 hash of the exact text as 14 lower-case hex digits; the same text always gives the same digits.
- **decision-for**: `decisionFor(doc, answer, now, comments)` is a decision on that type and round with `fingerprint(doc.body)`, `at` the ISO time of `now`, and `comments` only when there are some. Only the app makes one, when Ben presses a button.
- **changed-text**: `approved(task, type)` is true only when the latest round's decision is `approve` and its fingerprint is `fingerprint` of that round's body as it is now, so changed text, or a new round, needs approving again.
- **earlier-again**: it is false, too, when any document earlier in the order of `DOCUMENT_TYPES` (from `./workShape.ts`) was approved after this approval.

## Out of scope
Writing decisions, which only the app does on Ben's button press.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
 * ("Planner: a work order on each task (roles, stage, agent per step, checks, cost)"). */
=======
 * ("Planner: documents in rounds, each approval tied to the exact text"). */
>>>>>>> REPLACE
<<<<<<< SEARCH
import type { Decision, DocumentType, WorkDocument } from './workTypes.ts'
=======
import type { Decision, DocumentType, LineComment, WorkDocument } from './workTypes.ts'
import { DOCUMENT_TYPES } from './workShape.ts'

/** A short hash of the exact text, 14 hex digits (cyrb53), so an approval is tied to the text approved. */
export function fingerprint(body: string): string {
  let h1 = 0xdeadbeef
  let h2 = 0x41c6ce57
  for (let i = 0; i < body.length; i++) {
    const c = body.charCodeAt(i)
    h1 = Math.imul(h1 ^ c, 2654435761)
    h2 = Math.imul(h2 ^ c, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, '0')
}

/** Ben's answer on that round of the document, tied to its exact text. Only the app makes one, when Ben presses a button. */
export function decisionFor(doc: WorkDocument, answer: Decision['answer'], now: Date, comments?: LineComment[]): Decision {
  const decision: Decision = { documentType: doc.type, round: doc.round, answer, fingerprint: fingerprint(doc.body), at: now.toISOString() }
  if (comments !== undefined && comments.length > 0) decision.comments = comments
  return decision
}
>>>>>>> REPLACE
<<<<<<< SEARCH
/** True when the latest round of `type` has been approved, and the approval still holds. */
=======
const place = (type: DocumentType): number => DOCUMENT_TYPES.indexOf(type)

/** True when the latest round of `type` is approved and the approval holds: it was given to this exact text,
 * and no earlier document (in the order the work makes them) was approved after it. */
>>>>>>> REPLACE
<<<<<<< SEARCH
  return doc !== undefined && decisionOn(task, doc)?.answer === 'approve'
=======
  const d = doc === undefined ? undefined : decisionOn(task, doc)
  if (doc === undefined || d === undefined || d.answer !== 'approve' || d.fingerprint !== fingerprint(doc.body)) return false
  return !(task.decisions ?? []).some((e) => e.answer === 'approve' && place(e.documentType) < place(type) && e.at > d.at)
>>>>>>> REPLACE
```
