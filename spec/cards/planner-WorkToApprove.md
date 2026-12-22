# planner WorkToApprove.tsx

**File:** `src/planner/WorkToApprove.tsx`
**Tests:** `tests/planner-WorkToApprove.test.tsx`
**Depends on:** `src/planner/workTypes.ts`, `src/planner/workWaiting.ts`, `src/planner/decisions.ts`, `src/planner/TaskScreenshots.tsx`, `src/planner/workText.ts`, `src/shared/router.ts`

## Purpose
The work waiting for Ben on the Waiting for Ben page: for each task, the document to answer with its checks, screenshots and walkthrough, and Approve or Send back ("Planner: approve or send back from Waiting for Ben").

## Interface
```tsx
import type { JSX } from 'react'
import type { Decision, DocumentType, LineComment } from './workTypes.ts'
import type { WorkToDecide } from './workWaiting.ts'
export interface WorkToApproveProps {
  items: WorkToDecide[]
  onOpen: (taskId: string) => void
  onDecide: (taskId: string, type: DocumentType, answer: Decision['answer'], comments: LineComment[]) => boolean
}
export function WorkToApprove({ items, onOpen, onDecide }: WorkToApproveProps): JSX.Element
```

## Rules
- **none**: a `<section aria-labelledby="waiting-work">` with `<h2 id="waiting-work">` reading `Work to approve (n)`, a line saying what Approve and Send back do, then `None.` when there are no items.
- **build**: each item is an `<li>` holding an `<article aria-label={task.title}>`: the title as a link-style button that calls `onOpen(task.id)`; for a build review, `<h3>Checks</h3>` with each check's `checkText` (or `No checks yet.`) and `<TaskScreenshots task={task} />`; then `<h3>` reading for example `Build review, round 1, by Gemini` and the document's `documentLines`, one `<p>` each; for a build review with a walkthrough, `<h3>Walkthrough: what to open, what to do, what you should see</h3>` and an `<ol>` of the walkthrough's lines.
- **cards**: cards to approve show the cards alone, without checks, screenshots or walkthrough.
- **answers**: `Approve` (labelled `Approve: ` and the title) calls `onDecide(task.id, doc.type, 'approve', [])`. `Send back` (labelled `Send back: ` and the title) opens a form with a textarea labelled `What should change: ` and the title, a `Send back` submit and `Cancel`; submitting calls `onDecide(task.id, doc.type, 'send back', [{ line: 0, text: '', comment }])` and closes the form when it returns true.

- **review-link** ("Planner: a review page with a comment on each line"): after Send back, a link `Review line by line` (labelled `Review line by line: ` and the title) to `routeHash({ app: 'planner', view: 'review', id: task.id, params: { doc: doc.type } })` from `../shared/router.ts`.
- **old-walkthrough**: a walkthrough sent before the review (`submittedAt` earlier) is from an earlier build, so it is not shown.
## Out of scope
Comments on single lines, which the review page has.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { latestRound } from './decisions.ts'
import { TaskScreenshots } from './TaskScreenshots.tsx'
=======
import { latestRound } from './decisions.ts'
import { routeHash } from '../shared/router.ts'
import { TaskScreenshots } from './TaskScreenshots.tsx'
>>>>>>> REPLACE
<<<<<<< SEARCH
  const walkthrough = build ? latestRound(task, 'walkthrough') : undefined
=======
  const last = build ? latestRound(task, 'walkthrough') : undefined
  // A walkthrough sent before this review is from an earlier build, so it is not shown.
  const walkthrough = last !== undefined && last.submittedAt >= doc.submittedAt ? last : undefined
>>>>>>> REPLACE
<<<<<<< SEARCH
            <button type="button" className="secondary" aria-label={'Send back: ' + task.title} onClick={() => setAsking(true)}>Send back</button>
          </span>
=======
            <button type="button" className="secondary" aria-label={'Send back: ' + task.title} onClick={() => setAsking(true)}>Send back</button>
            <a href={routeHash({ app: 'planner', view: 'review', id: task.id, params: { doc: doc.type } })} aria-label={'Review line by line: ' + task.title}>Review line by line</a>
          </span>
>>>>>>> REPLACE
```
