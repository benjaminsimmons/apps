# planner WorkToApprove.tsx

**File:** `src/planner/WorkToApprove.tsx`
**Tests:** `tests/planner-WorkToApprove.test.tsx`
**Depends on:** `src/planner/workTypes.ts`, `src/planner/workWaiting.ts`, `src/planner/decisions.ts`, `src/planner/TaskScreenshots.tsx`, `src/planner/workText.ts`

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

## Out of scope
Comments on single lines, which the review page has.

## Exact code
Tested in a scratch copy; the runner applies it.

```
/** The work waiting for Ben on the Waiting for Ben page: for each task, the document to answer with its checks,
 * screenshots and walkthrough, and Approve or Send back ("Planner: approve or send back from Waiting for Ben"). */
import { useState, type JSX } from 'react'
import type { Decision, DocumentType, LineComment } from './workTypes.ts'
import type { WorkToDecide } from './workWaiting.ts'
import { latestRound } from './decisions.ts'
import { TaskScreenshots } from './TaskScreenshots.tsx'
import { agentName, checkText, DOCUMENT_NAMES, documentLines } from './workText.ts'

export interface WorkToApproveProps {
  items: WorkToDecide[]
  onOpen: (taskId: string) => void
  onDecide: (taskId: string, type: DocumentType, answer: Decision['answer'], comments: LineComment[]) => boolean
}

/** The section, with one entry per task waiting, or `None.` */
export function WorkToApprove({ items, onOpen, onDecide }: WorkToApproveProps): JSX.Element {
  return (
    <section aria-labelledby="waiting-work">
      <h2 id="waiting-work">Work to approve ({items.length})</h2>
      <p>Approve sends a build on to be merged into the test version; Send back returns it, with what should change, to be fixed.</p>
      {items.length === 0 ? <p className="empty">None.</p> : (
        <ul className="waiting-tasks">
          {items.map((item) => <WorkItem key={item.task.id} item={item} onOpen={onOpen} onDecide={onDecide} />)}
        </ul>
      )}
    </section>
  )
}

interface WorkItemProps extends Omit<WorkToApproveProps, 'items'> {
  item: WorkToDecide
}

/** One task: its title, which opens it, the document, and for a build its checks, screenshots and walkthrough, then the answers. */
function WorkItem({ item: { task, doc }, onOpen, onDecide }: WorkItemProps): JSX.Element {
  const [asking, setAsking] = useState(false)
  const [what, setWhat] = useState('')
  const box = 'work-what-' + task.id
  const build = doc.type === 'build review'
  const walkthrough = build ? latestRound(task, 'walkthrough') : undefined
  const checks = build ? task.work?.checks ?? [] : []
  const sendBack = () => onDecide(task.id, doc.type, 'send back', [{ line: 0, text: '', comment: what }])
  return (
    <li className="waiting-task work-waiting">
      <article aria-label={task.title}>
        <button type="button" className="link" onClick={() => onOpen(task.id)}>{task.title}</button>
        {build && <><h3>Checks</h3>{checks.length === 0 ? <p>No checks yet.</p> : <ul className="work-checks">{checks.map((c, i) => <li key={i}>{checkText(c)}</li>)}</ul>}</>}
        {build && <TaskScreenshots task={task} />}
        <h3>{DOCUMENT_NAMES[doc.type]}, round {doc.round}, by {agentName(doc.by)}</h3>
        <div className="work-document">{documentLines(doc.body).map((line, i) => <p key={i}>{line}</p>)}</div>
        {walkthrough !== undefined && <>
          <h3>Walkthrough: what to open, what to do, what you should see</h3>
          <ol className="work-walkthrough">{documentLines(walkthrough.body).map((line, i) => <li key={i}>{line}</li>)}</ol>
        </>}
        {asking ? (
          <form className="waiting-ask" onSubmit={(e) => { e.preventDefault(); if (sendBack()) { setAsking(false); setWhat('') } }}>
            <label htmlFor={box}>What should change: {task.title}</label>
            <textarea id={box} rows={2} value={what} onChange={(e) => setWhat(e.target.value)} />
            <button type="submit">Send back</button>
            <button type="button" className="secondary" onClick={() => setAsking(false)}>Cancel</button>
          </form>
        ) : (
          <span className="waiting-buttons">
            <button type="button" aria-label={'Approve: ' + task.title} onClick={() => onDecide(task.id, doc.type, 'approve', [])}>Approve</button>
            <button type="button" className="secondary" aria-label={'Send back: ' + task.title} onClick={() => setAsking(true)}>Send back</button>
          </span>
        )}
      </article>
    </li>
  )
}
```
