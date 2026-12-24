# planner WorkToApprove.tsx

**File:** `src/planner/WorkToApprove.tsx`
**Tests:** `tests/planner-WorkToApprove.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/workTypes.ts`, `src/planner/workWaiting.ts`, `src/planner/decisions.ts`, `src/planner/TaskScreenshots.tsx`, `src/planner/workText.ts`, `src/shared/router.ts`, `src/planner/CardsSummaryBox.tsx`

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
- **build**: each item is an `<li>` holding an `<article aria-label={task.title}>`: the title as a link-style button that calls `onOpen(task.id)`; for a build review, `<h3>Checks</h3>` with each check's `checkText` (or `No checks yet.`) and `<TaskScreenshots task={task} />`; then `<h3>` reading for example `Build review, round 1, by Gemini` and the document's `documentLines` in a `<div className="work-document">`, one `<p>` each; for a build review with a walkthrough, `<h3>Walkthrough: what to open, what to do, what you should see</h3>` and an `<ol>` of the walkthrough's lines.
- **cards**: cards to approve show the cards alone, without checks, screenshots or walkthrough.
- **cards-summary** ("Planner: the cards approval page leads with a short summary, with the full cards folded away"): for a `cards` document, the `work-document` div goes inside `<CardsSummaryBox body={doc.body}>`, so the item opens on the summary and the full text shows after `Show the full cards and tests`. Every other type shows the div as before. Approve still calls `onDecide(task.id, doc.type, 'approve', [])` with the full text folded away.
- **answers**: `Approve` (labelled `Approve: ` and the title) calls `onDecide(task.id, doc.type, 'approve', [])`. `Send back` (labelled `Send back: ` and the title) opens a form with a textarea labelled `What should change: ` and the title, a `Send back` submit and `Cancel`; submitting calls `onDecide(task.id, doc.type, 'send back', [{ line: 0, text: '', comment }])` and closes the form when it returns true.
- **review-link** ("Planner: a review page with a comment on each line"): after Send back, a link `Review line by line` (labelled `Review line by line: ` and the title) to `routeHash({ app: 'planner', view: 'review', id: task.id, params: { doc: doc.type } })` from `../shared/router.ts`.
- **old-walkthrough**: a walkthrough sent before the latest passing build or fix step (a `work.steps` entry with role `build` or `fix`, result `passed`, by its `at`) is from an earlier build, so it is not shown; with no such step the latest walkthrough shows.
- **written-before-review** ("Planner: show the walkthrough on Waiting for Ben when it was written before the review"): the runner's order is build, test (which writes the walkthrough), then review, so a walkthrough sent after the build but before the review shows. It is compared with the build, never with the review.
- **after-fix**: a walkthrough sent before the latest passing fix is from the build before it, so it is not shown.
- **on the test site** ("Build queue: a work order waiting for review is built where Ben can open it"): under a build's walkthrough, when the work order has a passed check named `on the test site`, a link to `./` opening in a new tab, `Follow the walkthrough on the test site (test build <n>)`, the number read from the check's output `test build <n>: …` and left out when absent; without that check, `This build is not on the test site yet: the runner puts it there on its next pass.`
- **wording** ("Build queue: a work order waiting for review is built where Ben can open it"): under the heading, `Approve accepts a build that is on the test site, and it joins Release to main; approving cards sends them on to be built. Send back returns it, with what should change, to be fixed.`

## Out of scope
Comments on single lines, which the review page has.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { TaskScreenshots } from './TaskScreenshots.tsx'
import { agentName, checkText, DOCUMENT_NAMES, documentLines } from './workText.ts'
=======
import { TaskScreenshots } from './TaskScreenshots.tsx'
import { CardsSummaryBox } from './CardsSummaryBox.tsx'
import { agentName, checkText, DOCUMENT_NAMES, documentLines } from './workText.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
  const testBuild = /test build (\d+)/.exec(onTest?.output ?? '')?.[1]
  const sendBack = () => onDecide(task.id, doc.type, 'send back', [{ line: 0, text: '', comment: what }])
=======
  const testBuild = /test build (\d+)/.exec(onTest?.output ?? '')?.[1]
  // Cards open on their short summary ("Planner: the cards approval page leads with a short summary, with the full cards folded away").
  const text = <div className="work-document">{documentLines(doc.body).map((line, i) => <p key={i}>{line}</p>)}</div>
  const sendBack = () => onDecide(task.id, doc.type, 'send back', [{ line: 0, text: '', comment: what }])
>>>>>>> REPLACE
<<<<<<< SEARCH
        <div className="work-document">{documentLines(doc.body).map((line, i) => <p key={i}>{line}</p>)}</div>
=======
        {doc.type === 'cards' ? <CardsSummaryBox body={doc.body}>{text}</CardsSummaryBox> : text}
>>>>>>> REPLACE
```
