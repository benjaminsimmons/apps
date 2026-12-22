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
- **once** ("Planner: a task shows once on Waiting for Ben"): a task under Work to approve is left out of Plans to approve and Builds to check, even when it still has the older `waiting` field, so it shows and counts once.
## Out of scope
Answering several tasks at once.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
export function WaitingPage({ data, onOpen, onApprove, onAskForChanges, onDecide }: WaitingPageProps): JSX.Element {
  const groups = waitingTasks(data)
  const work = workWaiting(data)
  const total = groups.plan.length + groups.build.length + work.length
=======
export function WaitingPage({ data, onOpen, onApprove, onAskForChanges, onDecide }: WaitingPageProps): JSX.Element {
  const work = workWaiting(data)
  // A task with a work order waiting shows once, under Work to approve, even if it still has the older waiting field.
  const inWork = new Set(work.map((w) => w.task.id))
  const all = waitingTasks(data)
  const groups: Record<Waiting, Task[]> = { plan: all.plan.filter((t) => !inWork.has(t.id)), build: all.build.filter((t) => !inWork.has(t.id)) }
  const total = groups.plan.length + groups.build.length + work.length
>>>>>>> REPLACE
```
