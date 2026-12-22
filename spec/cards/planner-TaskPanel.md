# planner TaskPanel.tsx

**File:** `src/planner/TaskPanel.tsx`
**Tests:** `tests/planner-TaskPanel.test.tsx`
**Depends on:** `src/shared/driveStore.ts`, `src/planner/DetailPanel.tsx`, `src/planner/types.ts`, `src/planner/actions.ts`, `src/shared/download.ts`, `src/shared/gemini.ts`, `src/planner/views.ts`, `src/planner/layouts.ts`, `src/planner/ics.ts`, `src/planner/suggest.ts`, `src/planner/suggestNotes.ts`, `src/planner/NotesSuggest.tsx`, `src/planner/suggestCard.ts`, `src/planner/CardSuggest.tsx`, `src/planner/StepsEditor.tsx`, `src/planner/customFields.ts`, `src/shared/attachContext.ts`, `src/planner/BranchReview.tsx`, `src/planner/WorkIssueBox.tsx`, `src/planner/StartWorkButtons.tsx`, `src/planner/codingSetting.ts`

## Purpose
The open task's pop-up: its details, its steps, its reminder file, and the steps Gemini suggests.

## Interface
```ts
export interface TaskPanelProps {
  /** The open task, or null. Keep the panel on the page when it is null, so it knows Gemini is still answering. */
  task: Task | null
  data: PlannerData
  actions: Actions
  /** True while the phone menu covers the page. */
  inert: boolean
  geminiKey: string
  fetchFn: FetchLike
  /** Shows a message, such as why Gemini could not answer; '' clears it. */
  onNote: (text: string) => void
  onClose: () => void
  /** The page's messages, shown above the steps. */
  children: ReactNode
}

export function TaskPanel(props: TaskPanelProps): JSX.Element | null
```

## Rules
- **no-task**: with no open task it shows nothing. `PlannerApp.tsx` keeps it on the page all the time, so it still knows Gemini is answering if the task is closed and opened again.
- **details**: a `DetailPanel` whose `key` is the task's id. Saving calls `actions.save`.
- **delete**: deleting closes the pop-up once `actions.remove` returns true.
- **messages**: `children`, the page's messages, come before the steps, so a Gemini error shows beside them.
- **steps**: `StepsEditor` calls the step actions. It gets `onMove` only when the move buttons setting is on.
- **reminder**: `Download reminder` saves `planner-reminder.ics` from the details as typed so far, saved or not.
- **suggest**: with a Gemini key, `onSuggest` asks Gemini for steps, clears the message with `onNote('')` and adds them. On failure it gives the error's message to `onNote`. The button stays off until Gemini answers.
- **write-notes**: with a Gemini key, `NotesSuggest` comes straight after `children`. Asking sends `notesPrompt(task, data)`; a readable answer clears the message with `onNote('')` and is offered for that task only (it is not shown on another task); an unreadable one gives `NOTES_UNREAD` to `onNote`, and a failure the error's message. Nothing changes until the person accepts: then the steps are added with `actions.addSteps` and the notes with the `DetailPanel`'s `notesRef` handle (`addNotes`), and the offer goes. Discard drops it.
- **spec-card**: with a Gemini key, `CardSuggest` comes straight after `NotesSuggest`. Asking sends `cardPrompt(task, data)`; a card read by `parseCard` clears the message and is offered for that task only; no card gives `NOTES_UNREAD` to `onNote`, a failure the error's message. "Add to the notes" calls the `notesRef` handle's `addNotes(CARD_HEADING + '\n\n' + card)` and the offer goes only when that returns true; Discard drops it ("Planner: draft a spec card with Gemini from a task").
- **custom-fields**: passes `fields={liveFields(data)}`.
- **attachments**: the `DetailPanel` sits in `<AttachmentKeyContext.Provider value={{ id: task.id, title: task.title }}>` (from `src/shared/attachContext.ts`), so attachment fields use that task's folder.
- **repo** ("Planner: link a task's spec cards and branch"): `DetailPanel` gets `repo={data.settings.repo}`.

- **branch-review** ("Planner: Gemini reviews a task's branch diff"): after the spec card suggestion, `<BranchReview>` with the task, `data.settings.repo`, `fetchFn`, the Gemini key, and `onFindings` calling `actions.geminiReview(task.id, branch, findings)`.
- **work-issue** ("Planner: post work orders as GitHub issues for runners that cannot reach Drive"): after `<BranchReview>`, `<WorkIssueBox>` with the task, `data.settings.repo` and `fetchFn`.
- **start-work** ("Planner: start work on a task or a Focus plan from Planner"): `<StartWorkButton task={task} onStart={actions.startWork} />` (from `./StartWorkButtons.tsx`) comes just before the branch review.
- **coding** ("Planner: a setting that turns on coding with AI"): `coding = codingOn(data)` (from `./codingSetting.ts`); Start work, the branch review and the GitHub issue box show only while `coding`, and `DetailPanel` gets `coding={coding}` to hide the work order.
## Out of scope
Choosing which task is open, and what closing does to the address.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { StartWorkButton } from './StartWorkButtons.tsx'
import { AttachmentKeyContext } from '../shared/attachContext.ts'
=======
import { StartWorkButton } from './StartWorkButtons.tsx'
import { codingOn } from './codingSetting.ts'
import { AttachmentKeyContext } from '../shared/attachContext.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
  }
  return (
=======
  }
  // Start work, the work order, the branch review and the GitHub issue show only with Coding with AI on.
  const coding = codingOn(data)
  return (
>>>>>>> REPLACE
<<<<<<< SEARCH
      onDelete={() => { if (actions.remove(task.id)) onClose() }} onClose={onClose} onReminderFile={saveReminder} notesRef={notesRef}>
=======
      onDelete={() => { if (actions.remove(task.id)) onClose() }} onClose={onClose} onReminderFile={saveReminder} notesRef={notesRef} coding={coding}>
>>>>>>> REPLACE
<<<<<<< SEARCH
      <StartWorkButton task={task} onStart={actions.startWork} />
      <BranchReview task={task} repo={data.settings.repo} fetchFn={props.fetchFn} geminiKey={props.geminiKey} onFindings={(branch, findings) => actions.geminiReview(task.id, branch, findings)} />
      <WorkIssueBox task={task} repo={data.settings.repo} fetchFn={props.fetchFn} />
=======
      {coding && <>
        <StartWorkButton task={task} onStart={actions.startWork} />
        <BranchReview task={task} repo={data.settings.repo} fetchFn={props.fetchFn} geminiKey={props.geminiKey} onFindings={(branch, findings) => actions.geminiReview(task.id, branch, findings)} />
        <WorkIssueBox task={task} repo={data.settings.repo} fetchFn={props.fetchFn} />
      </>}
>>>>>>> REPLACE
```
