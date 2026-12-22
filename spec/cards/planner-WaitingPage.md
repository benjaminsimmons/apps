# planner WaitingPage.tsx

**File:** `src/planner/WaitingPage.tsx`
**Tests:** `tests/planner-WaitingPage.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/waiting.ts`

## Purpose
The Waiting for Ben page ("Show what Claude is waiting for me to review and approve"): every open task Claude is waiting for Ben to review, as plans to approve and builds to check, each with Approve and Ask for changes.

## Rules
- **page**: a `section.waiting-page` with the `h1#view-title` "Waiting for Ben" and a subtitle: "Nothing is waiting for you.", "1 task is waiting for you." or "<n> tasks are waiting for you.".
- **groups**: for each of `WAITING`, in order, a section labelled by its `h2`, "Plans to approve (<n>)" or "Builds to check (<n>)", holding `ul.waiting-tasks` or, with none, `<p className="empty">None.</p>`.
- **row**: each `li.waiting-task` has the title as a `link` button that opens the task, its list name in `span.waiting-list`, and `span.waiting-buttons` with "Approve" (`aria-label` `Approve: <title>`) and a secondary "Ask for changes" (`Ask for changes: <title>`).
- **ask**: Ask for changes shows `form.waiting-ask` in place of the buttons: a textarea labelled "What should change: <title>", "Send back", which calls `onAskForChanges(id, what)` and closes the form when it returns true, and a secondary "Cancel".

## Out of scope
Answering several tasks at once.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { useState, type JSX } from 'react'
import type { PlannerData, Task, Waiting } from './types.ts'
import { WAITING, waitingTasks } from './waiting.ts'

export interface WaitingPageProps {
  data: PlannerData
  onOpen: (taskId: string) => void
  onApprove: (taskId: string) => boolean
  onAskForChanges: (taskId: string, what: string) => boolean
}

const HEADINGS: Record<Waiting, string> = { plan: 'Plans to approve', build: 'Builds to check' }

/** Every open task Claude is waiting for Ben to review, as plans to approve and builds to check, each with Approve and Ask for changes. */
export function WaitingPage({ data, onOpen, onApprove, onAskForChanges }: WaitingPageProps): JSX.Element {
  const groups = waitingTasks(data)
  const total = groups.plan.length + groups.build.length
  return (
    <section className="waiting-page" aria-labelledby="view-title">
      <h1 id="view-title">Waiting for Ben</h1>
      <p className="subtitle">{total === 0 ? 'Nothing is waiting for you.' : total === 1 ? '1 task is waiting for you.' : total + ' tasks are waiting for you.'}</p>
      {WAITING.map(([kind]) => (
        <section key={kind} aria-labelledby={'waiting-' + kind}>
          <h2 id={'waiting-' + kind}>{HEADINGS[kind]} ({groups[kind].length})</h2>
          {groups[kind].length === 0 ? <p className="empty">None.</p> : (
            <ul className="waiting-tasks">
              {groups[kind].map((t) => <WaitingRow key={t.id} task={t} list={data.lists.find((l) => l.id === t.listId)?.name ?? ''}
                onOpen={onOpen} onApprove={onApprove} onAskForChanges={onAskForChanges} />)}
            </ul>
          )}
        </section>
      ))}
    </section>
  )
}

interface WaitingRowProps extends Omit<WaitingPageProps, 'data'> {
  task: Task
  list: string
}

/** One waiting task: its title, which opens it, its list, and the two answers; Ask for changes first asks what should change. */
function WaitingRow({ task, list, onOpen, onApprove, onAskForChanges }: WaitingRowProps): JSX.Element {
  const [asking, setAsking] = useState(false)
  const [what, setWhat] = useState('')
  const box = 'waiting-what-' + task.id
  return (
    <li className="waiting-task">
      <button type="button" className="link" onClick={() => onOpen(task.id)}>{task.title}</button>
      {list !== '' && <span className="waiting-list">{list}</span>}
      {asking ? (
        <form className="waiting-ask" onSubmit={(e) => { e.preventDefault(); if (onAskForChanges(task.id, what)) { setAsking(false); setWhat('') } }}>
          <label htmlFor={box}>What should change: {task.title}</label>
          <textarea id={box} rows={2} value={what} onChange={(e) => setWhat(e.target.value)} />
          <button type="submit">Send back</button>
          <button type="button" className="secondary" onClick={() => setAsking(false)}>Cancel</button>
        </form>
      ) : (
        <span className="waiting-buttons">
          <button type="button" aria-label={'Approve: ' + task.title} onClick={() => onApprove(task.id)}>Approve</button>
          <button type="button" className="secondary" aria-label={'Ask for changes: ' + task.title} onClick={() => setAsking(true)}>Ask for changes</button>
        </span>
      )}
    </li>
  )
}
```
