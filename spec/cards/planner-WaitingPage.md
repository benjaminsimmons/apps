# planner WaitingPage.tsx

**File:** `src/planner/WaitingPage.tsx`
**Tests:** `tests/planner-WaitingPage.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/waiting.ts`, `src/planner/workWaiting.ts`, `src/planner/WorkToApprove.tsx`, `src/planner/workTypes.ts`

## Purpose
The Waiting for Ben page ("Show what Claude is waiting for me to review and approve"): every open task Claude is waiting for Ben to review, as plans to approve and builds to check, each with Approve and Ask for changes.

## Rules
- **page**: a `section.waiting-page` with the `h1#view-title` "Waiting for Ben" and a subtitle: "Nothing is waiting for you.", "1 task is waiting for you." or "<n> tasks are waiting for you.".
- **groups**: for each of `WAITING`, in order, a section labelled by its `h2`, "Plans to approve (<n>)" or "Builds to check (<n>)", holding `ul.waiting-tasks` or, with none, `<p className="empty">None.</p>`.
- **row**: each `li.waiting-task` has the title as a `link` button that opens the task, its list name in `span.waiting-list`, and `span.waiting-buttons` with "Approve" (`aria-label` `Approve: <title>`) and a secondary "Ask for changes" (`Ask for changes: <title>`).
- **ask**: Ask for changes shows `form.waiting-ask` in place of the buttons: a textarea labelled "What should change: <title>", "Send back", which calls `onAskForChanges(id, what)` and closes the form when it returns true, and a secondary "Cancel".

- **work** ("Planner: approve or send back from Waiting for Ben"): a prop `onDecide(taskId, type, answer, comments)`; straight after the subtitle, `<WorkToApprove items={workWaiting(data)} onOpen={onOpen} onDecide={onDecide} />` (from `./WorkToApprove.tsx` and `./workWaiting.ts`), and the count in the subtitle includes those tasks.
## Out of scope
Answering several tasks at once.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { WAITING, waitingTasks } from './waiting.ts'

=======
import { WAITING, waitingTasks } from './waiting.ts'
import type { Decision, DocumentType, LineComment } from './workTypes.ts'
import { workWaiting } from './workWaiting.ts'
import { WorkToApprove } from './WorkToApprove.tsx'

>>>>>>> REPLACE
<<<<<<< SEARCH
  onAskForChanges: (taskId: string, what: string) => boolean
}
=======
  onAskForChanges: (taskId: string, what: string) => boolean
  /** Records Ben's answer on a task's document ("Planner: approve or send back from Waiting for Ben"). */
  onDecide: (taskId: string, type: DocumentType, answer: Decision['answer'], comments: LineComment[]) => boolean
}
>>>>>>> REPLACE
<<<<<<< SEARCH
export function WaitingPage({ data, onOpen, onApprove, onAskForChanges }: WaitingPageProps): JSX.Element {
=======
export function WaitingPage({ data, onOpen, onApprove, onAskForChanges, onDecide }: WaitingPageProps): JSX.Element {
>>>>>>> REPLACE
<<<<<<< SEARCH
  const total = groups.plan.length + groups.build.length
=======
  const work = workWaiting(data)
  const total = groups.plan.length + groups.build.length + work.length
>>>>>>> REPLACE
<<<<<<< SEARCH
      <p className="subtitle">{total === 0 ? 'Nothing is waiting for you.' : total === 1 ? '1 task is waiting for you.' : total + ' tasks are waiting for you.'}</p>
      {WAITING.map(([kind]) => (
=======
      <p className="subtitle">{total === 0 ? 'Nothing is waiting for you.' : total === 1 ? '1 task is waiting for you.' : total + ' tasks are waiting for you.'}</p>
      <WorkToApprove items={work} onOpen={onOpen} onDecide={onDecide} />
      {WAITING.map(([kind]) => (
>>>>>>> REPLACE
<<<<<<< SEARCH
interface WaitingRowProps extends Omit<WaitingPageProps, 'data'> {
=======
interface WaitingRowProps extends Omit<WaitingPageProps, 'data' | 'onDecide'> {
>>>>>>> REPLACE
```
