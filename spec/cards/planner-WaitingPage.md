# planner WaitingPage.tsx

**File:** `src/planner/WaitingPage.tsx`
**Tests:** `tests/planner-WaitingPage.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/waiting.ts`, `src/planner/workWaiting.ts`, `src/planner/WorkToApprove.tsx`, `src/planner/workTypes.ts`, `src/planner/codingSetting.ts`

## Purpose
The Waiting for you page ("Show what Claude is waiting for me to review and approve"): every open task Claude is waiting for Ben to review, as plans to approve and builds to check, each with Approve and Ask for changes.

## Rules
- **page**: a `section.waiting-page` with the `h1#view-title` "Waiting for you" and a subtitle: "Nothing is waiting for you.", "1 task is waiting for you." or "<n> tasks are waiting for you.".
- **groups**: for each of `WAITING`, in order, a section labelled by its `h2`, "Plans to approve (<n>)" or "Builds to check (<n>)", holding `ul.waiting-tasks` or, with none, `<p className="empty">None.</p>`.
- **row**: each `li.waiting-task` has the title as a `link` button that opens the task, its list name in `span.waiting-list`, and `span.waiting-buttons` with "Approve" (`aria-label` `Approve: <title>`) and a secondary "Ask for changes" (`Ask for changes: <title>`).
- **ask**: Ask for changes shows `form.waiting-ask` in place of the buttons: a textarea labelled "What should change: <title>", "Send back", which calls `onAskForChanges(id, what)` and closes the form when it returns true, and a secondary "Cancel".

- **work** ("Planner: approve or send back from Waiting for Ben"): straight after the subtitle, `<WorkToApprove items={workWaiting(data)} onOpen={onOpen} />` (from `./WorkToApprove.tsx` and `./workWaiting.ts`), and the count in the subtitle includes those tasks. They are answered on the review page only ("Planner: build reviews open as a short, structured page").
- **once** ("Planner: a task shows once on Waiting for Ben"): a task under Work to approve is left out of Plans to approve and Builds to check, even when it still has the older `waiting` field, so it shows and counts once.
- **waiting-for-you** ("Planner: name the waiting page for whoever uses Planner"): the heading is "Waiting for you", so the page reads the same for whoever uses Planner; no text on it names Ben.

- **coding** ("Planner: a setting that turns on coding with AI"): Work to approve, and the work waiting counted in the summary, show only while `codingOn(data)` (from `./codingSetting.ts`); with it off the work waiting is empty.
- **main-release** ("Build queue: work orders approved on the test site are queued for release to main, with one approval for the release"): with Coding with AI on, after Work to approve, `MainReleaseSection` with `mainRelease(data)` and `onApproveMainRelease`.
- **notice** ("Planner: notify me when something new is waiting for me, while Planner is open"): under the subtitle, `WaitingNoticeSetting`.

## Out of scope
Answering several tasks at once.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { WAITING, waitingTasks } from './waiting.ts'
import type { Decision, DocumentType, LineComment } from './workTypes.ts'
import { workWaiting } from './workWaiting.ts'
=======
import { WAITING, waitingTasks } from './waiting.ts'
import { workWaiting } from './workWaiting.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
  onAskForChanges: (taskId: string, what: string) => boolean
  /** Records Ben's answer on a task's document ("Planner: approve or send back from Waiting for Ben"). */
  onDecide: (taskId: string, type: DocumentType, answer: Decision['answer'], comments: LineComment[]) => boolean
  /** Approves releasing integration to main ("Build queue: work orders approved on the test site are queued for release to main, with one approval for the release"). */
=======
  onAskForChanges: (taskId: string, what: string) => boolean
  /** Approves releasing integration to main ("Build queue: work orders approved on the test site are queued for release to main, with one approval for the release"). */
>>>>>>> REPLACE
<<<<<<< SEARCH
export function WaitingPage({ data, onOpen, onApprove, onAskForChanges, onDecide, onApproveMainRelease }: WaitingPageProps): JSX.Element {
=======
export function WaitingPage({ data, onOpen, onApprove, onAskForChanges, onApproveMainRelease }: WaitingPageProps): JSX.Element {
>>>>>>> REPLACE
<<<<<<< SEARCH
      {coding && <WorkToApprove items={work} onOpen={onOpen} onDecide={onDecide} />}
=======
      {coding && <WorkToApprove items={work} onOpen={onOpen} />}
>>>>>>> REPLACE
<<<<<<< SEARCH
interface WaitingRowProps extends Omit<WaitingPageProps, 'data' | 'onDecide' | 'onApproveMainRelease'> {
=======
interface WaitingRowProps extends Omit<WaitingPageProps, 'data' | 'onApproveMainRelease'> {
>>>>>>> REPLACE
```
