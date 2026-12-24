# planner TaskPanel.tsx

**File:** `src/planner/TaskPanel.tsx`
**Tests:** `tests/planner-TaskPanel.test.tsx`
**Depends on:** `src/shared/driveStore.ts`, `src/planner/DetailPanel.tsx`, `src/planner/types.ts`, `src/planner/actions.ts`, `src/shared/download.ts`, `src/shared/gemini.ts`, `src/planner/views.ts`, `src/planner/layouts.ts`, `src/planner/ics.ts`, `src/planner/suggest.ts`, `src/planner/suggestNotes.ts`, `src/planner/NotesSuggest.tsx`, `src/planner/suggestCard.ts`, `src/planner/CardSuggest.tsx`, `src/planner/StepsEditor.tsx`, `src/planner/customFields.ts`, `src/shared/attachContext.ts`, `src/planner/BranchReview.tsx`, `src/planner/WorkIssueBox.tsx`, `src/planner/StartWorkButtons.tsx`, `src/planner/codingSetting.ts`, `src/planner/agentSettings.ts`, `src/planner/readiness.ts`, `src/planner/checkReadiness.ts`, `src/planner/ReadinessCheck.tsx`

## Purpose
The open task's pop-up: its details, its steps, its reminder file, the steps Gemini suggests, and, on a development task, Gemini's readiness check before Start work.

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
- **spec-card**: with a Gemini key, on a task that is not development work (`devWork` false, see **readiness**), `CardSuggest` comes straight after `NotesSuggest`. Asking sends `cardPrompt(task, data)`; a card read by `parseCard` clears the message and is offered for that task only; no card gives `NOTES_UNREAD` to `onNote`, a failure the error's message. "Add to the notes" calls the `notesRef` handle's `addNotes(CARD_HEADING + '\n\n' + card)` and the offer goes only when that returns true; Discard drops it ("Planner: draft a spec card with Gemini from a task").
- **readiness** ("Planner: a readiness check with Gemini before Start work, in place of the spec card draft"): `devWork` is `coding && isDevTask(data, task)` (`isDevTask` from `./codingSetting.ts`). With a Gemini key and `devWork`, `<ReadinessCheck>` comes straight after `NotesSuggest`, in place of `CardSuggest` (which then does not show). Its `onCheck` calls `checkReadiness(task, data, attachmentStore, { id: task.id, title: task.title }, ask)`, where `ask` is `(prompt, files) => askGemini(props.fetchFn, props.geminiKey, prompt, READINESS_MODEL, files)`; its `onAddQuestions` is `(questions) => notesRef.current?.addNotes(questionsNotes(questions)) === true`.
- **attachment-store**: `attachmentStore` is `useContext(AttachmentStoreContext)` (from `../shared/attachContext.ts`), read with the other hooks before `if (task === null) return null`.
- **custom-fields**: passes `fields={liveFields(data)}`.
- **attachments**: the `DetailPanel` sits in `<AttachmentKeyContext.Provider value={{ id: task.id, title: task.title }}>` (from `src/shared/attachContext.ts`), so attachment fields use that task's folder.
- **repo** ("Planner: link a task's spec cards and branch"): `DetailPanel` gets `repo={data.settings.repo}`.
- **branch-review** ("Planner: Gemini reviews a task's branch diff"): after Start work, `<BranchReview>` with the task, `data.settings.repo`, `fetchFn`, the Gemini key, and `onFindings` calling `actions.geminiReview(task.id, branch, findings)`.
- **work-issue** ("Planner: post work orders as GitHub issues for runners that cannot reach Drive"): after `<BranchReview>`, `<WorkIssueBox>` with the task, `data.settings.repo` and `fetchFn`.
- **start-work** ("Planner: start work on a task or a Focus plan from Planner"): `<StartWorkButton task={task} data={data} onStart={actions.startWork} />` (from `./StartWorkButtons.tsx`) comes just before the branch review, after the readiness check.
- **coding** ("Planner: a setting that turns on coding with AI"): `coding = codingOn(data)` (from `./codingSetting.ts`); Start work, the branch review and the GitHub issue box show only while `coding`, and `DetailPanel` gets `coding={coding}` to hide the work order.
- **dev-only**: Start work gets the file, so it shows only on development tasks ("Planner: Start work only on development tasks, so a mixed sprint never sends personal tasks to the runner").

## Shape
The new lines; everything else in the file stays as it is:
```tsx
const attachmentStore = useContext(AttachmentStoreContext)   // with the other hooks, before the early return
// …after `const coding = codingOn(data)`:
const devWork = coding && isDevTask(data, task)
const checkReady = () => checkReadiness(task, data, attachmentStore, { id: task.id, title: task.title },
  (prompt, files) => askGemini(props.fetchFn, props.geminiKey, prompt, READINESS_MODEL, files))
// …in the JSX, after NotesSuggest:
{props.geminiKey !== '' && !devWork && <CardSuggest card={card} busy={drafting} onAsk={() => { void draft() }} onAccept={addCard} onDiscard={() => setCardOffer(null)} />}
{props.geminiKey !== '' && devWork && <ReadinessCheck onCheck={checkReady} onAddQuestions={(questions) => notesRef.current?.addNotes(questionsNotes(questions)) === true} />}
```

## Out of scope
Choosing which task is open, and what closing does to the address.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { useRef, useState, type JSX, type ReactNode } from 'react'
=======
import { useContext, useRef, useState, type JSX, type ReactNode } from 'react'
>>>>>>> REPLACE
<<<<<<< SEARCH
import { codingOn } from './codingSetting.ts'
=======
import { codingOn, isDevTask } from './codingSetting.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
import { AttachmentKeyContext } from '../shared/attachContext.ts'
=======
import { AttachmentKeyContext, AttachmentStoreContext } from '../shared/attachContext.ts'
import { READINESS_MODEL, questionsNotes } from './readiness.ts'
import { checkReadiness } from './checkReadiness.ts'
import { ReadinessCheck } from './ReadinessCheck.tsx'
>>>>>>> REPLACE
<<<<<<< SEARCH
  const [cardOffer, setCardOffer] = useState<{ taskId: string; card: string } | null>(null)
  if (task === null) return null
=======
  const [cardOffer, setCardOffer] = useState<{ taskId: string; card: string } | null>(null)
  const attachmentStore = useContext(AttachmentStoreContext)
  if (task === null) return null
>>>>>>> REPLACE
<<<<<<< SEARCH
  const coding = codingOn(data)
  return (
=======
  const coding = codingOn(data)
  // On a development task, Gemini checks the task is ready in place of drafting a spec card.
  const devWork = coding && isDevTask(data, task)
  const checkReady = () => checkReadiness(task, data, attachmentStore, { id: task.id, title: task.title },
    (prompt, files) => askGemini(props.fetchFn, props.geminiKey, prompt, READINESS_MODEL, files))
  return (
>>>>>>> REPLACE
<<<<<<< SEARCH
      {props.geminiKey !== '' && <CardSuggest card={card} busy={drafting} onAsk={() => { void draft() }} onAccept={addCard} onDiscard={() => setCardOffer(null)} />}
=======
      {props.geminiKey !== '' && !devWork && <CardSuggest card={card} busy={drafting} onAsk={() => { void draft() }} onAccept={addCard} onDiscard={() => setCardOffer(null)} />}
      {props.geminiKey !== '' && devWork && <ReadinessCheck onCheck={checkReady} onAddQuestions={(questions) => notesRef.current?.addNotes(questionsNotes(questions)) === true} />}
>>>>>>> REPLACE
```
