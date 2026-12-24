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

- **work** ("Planner: approve or send back from Waiting for Ben"): a prop `onDecide(taskId, type, answer, comments)`; straight after the subtitle, `<WorkToApprove items={workWaiting(data)} onOpen={onOpen} onDecide={onDecide} />` (from `./WorkToApprove.tsx` and `./workWaiting.ts`), and the count in the subtitle includes those tasks.
- **once** ("Planner: a task shows once on Waiting for Ben"): a task under Work to approve is left out of Plans to approve and Builds to check, even when it still has the older `waiting` field, so it shows and counts once.
- **waiting-for-you** ("Planner: name the waiting page for whoever uses Planner"): the heading is "Waiting for you", so the page reads the same for whoever uses Planner; no text on it names Ben.

- **coding** ("Planner: a setting that turns on coding with AI"): Work to approve, and the work waiting counted in the summary, show only while `codingOn(data)` (from `./codingSetting.ts`); with it off the work waiting is empty.
- **main-release** ("Build queue: work orders approved on the test site are queued for release to main, with one approval for the release"): with Coding with AI on, after Work to approve, `MainReleaseSection` with `mainRelease(data)` and `onApproveMainRelease`.

## Out of scope
Answering several tasks at once.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { codingOn } from './codingSetting.ts'

=======
import { codingOn } from './codingSetting.ts'
import { mainRelease } from './mainRelease.ts'
import { MainReleaseSection } from './MainReleaseSection.tsx'

>>>>>>> REPLACE
<<<<<<< SEARCH
  onDecide: (taskId: string, type: DocumentType, answer: Decision['answer'], comments: LineComment[]) => boolean
}
=======
  onDecide: (taskId: string, type: DocumentType, answer: Decision['answer'], comments: LineComment[]) => boolean
  /** Approves releasing integration to main ("Build queue: work orders approved on the test site are queued for release to main, with one approval for the release"). */
  onApproveMainRelease: () => boolean
}
>>>>>>> REPLACE
<<<<<<< SEARCH
export function WaitingPage({ data, onOpen, onApprove, onAskForChanges, onDecide }: WaitingPageProps): JSX.Element {
=======
export function WaitingPage({ data, onOpen, onApprove, onAskForChanges, onDecide, onApproveMainRelease }: WaitingPageProps): JSX.Element {
>>>>>>> REPLACE
<<<<<<< SEARCH
      {coding && <WorkToApprove items={work} onOpen={onOpen} onDecide={onDecide} />}
      {WAITING.map(([kind]) => (
=======
      {coding && <WorkToApprove items={work} onOpen={onOpen} onDecide={onDecide} />}
      {coding && <MainReleaseSection release={mainRelease(data)} onApprove={onApproveMainRelease} />}
      {WAITING.map(([kind]) => (
>>>>>>> REPLACE
<<<<<<< SEARCH
interface WaitingRowProps extends Omit<WaitingPageProps, 'data' | 'onDecide'> {
=======
interface WaitingRowProps extends Omit<WaitingPageProps, 'data' | 'onDecide' | 'onApproveMainRelease'> {
>>>>>>> REPLACE
```
