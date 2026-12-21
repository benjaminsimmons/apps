# planner TaskPanel.tsx

**File:** `src/planner/TaskPanel.tsx`
**Tests:** `tests/planner-TaskPanel.test.tsx`
**Depends on:** `src/shared/driveStore.ts`, `src/planner/DetailPanel.tsx`, `src/planner/types.ts`, `src/planner/actions.ts`, `src/shared/download.ts`, `src/shared/gemini.ts`, `src/planner/views.ts`, `src/planner/layouts.ts`, `src/planner/ics.ts`, `src/planner/suggest.ts`, `src/planner/suggestNotes.ts`, `src/planner/NotesSuggest.tsx`, `src/planner/suggestCard.ts`, `src/planner/CardSuggest.tsx`, `src/planner/StepsEditor.tsx`, `src/planner/customFields.ts`, `src/shared/attachContext.ts`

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

## Out of scope
Choosing which task is open, and what closing does to the address.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { useState, type JSX, type ReactNode } from 'react'
=======
import { useRef, useState, type JSX, type ReactNode } from 'react'
>>>>>>> REPLACE
<<<<<<< SEARCH
import type { DetailPanelProps } from './DetailPanel.tsx'
=======
import type { DetailNotesHandle, DetailPanelProps } from './DetailPanel.tsx'
>>>>>>> REPLACE
<<<<<<< SEARCH
import { parseSteps, stepsPrompt } from './suggest.ts'
import { DetailPanel } from './DetailPanel.tsx'
=======
import { parseSteps, stepsPrompt } from './suggest.ts'
import { NOTES_UNREAD, notesPrompt, parseNotes, type NotesSuggestion } from './suggestNotes.ts'
import { NotesSuggest } from './NotesSuggest.tsx'
import { CARD_HEADING, cardPrompt, parseCard } from './suggestCard.ts'
import { CardSuggest } from './CardSuggest.tsx'
import { DetailPanel } from './DetailPanel.tsx'
>>>>>>> REPLACE
<<<<<<< SEARCH
  const [suggesting, setSuggesting] = useState(false)
  if (task === null) return null
=======
  const [suggesting, setSuggesting] = useState(false)
  const [writing, setWriting] = useState(false)
  const [offer, setOffer] = useState<{ taskId: string; suggestion: NotesSuggestion } | null>(null)
  const notesRef = useRef<DetailNotesHandle>(null)
  const [drafting, setDrafting] = useState(false)
  const [cardOffer, setCardOffer] = useState<{ taskId: string; card: string } | null>(null)
  if (task === null) return null
>>>>>>> REPLACE
<<<<<<< SEARCH
  }
  const saveReminder: DetailPanelProps['onReminderFile'] = (c) => {
=======
  }
  const write = async () => {
    setWriting(true)
    try {
      const found = parseNotes(await askGemini(props.fetchFn, props.geminiKey, notesPrompt(task, data)))
      if (found === null) {
        onNote(NOTES_UNREAD)
      } else {
        onNote('')
        setOffer({ taskId: task.id, suggestion: found })
      }
    } catch (e) {
      onNote(e instanceof Error ? e.message : String(e))
    } finally {
      setWriting(false)
    }
  }
  const shown = offer !== null && offer.taskId === task.id ? offer.suggestion : null
  const accept = () => {
    if (shown === null) return
    if (shown.steps.length > 0) actions.addSteps(task.id, shown.steps)
    if (shown.notes !== '') notesRef.current?.addNotes(shown.notes)
    setOffer(null)
  }
  const draft = async () => {
    setDrafting(true)
    try {
      const card = parseCard(await askGemini(props.fetchFn, props.geminiKey, cardPrompt(task, data)))
      if (card === null) {
        onNote(NOTES_UNREAD)
      } else {
        onNote('')
        setCardOffer({ taskId: task.id, card })
      }
    } catch (e) {
      onNote(e instanceof Error ? e.message : String(e))
    } finally {
      setDrafting(false)
    }
  }
  const card = cardOffer !== null && cardOffer.taskId === task.id ? cardOffer.card : null
  const addCard = () => {
    if (card !== null && notesRef.current?.addNotes(CARD_HEADING + '\n\n' + card) === true) setCardOffer(null)
  }
  const saveReminder: DetailPanelProps['onReminderFile'] = (c) => {
>>>>>>> REPLACE
<<<<<<< SEARCH
      onDelete={() => { if (actions.remove(task.id)) onClose() }} onClose={onClose} onReminderFile={saveReminder}>
      {props.children}
      <StepsEditor task={task} onAdd={(title) => actions.addStep(task.id, title)} onToggle={(id) => { actions.toggleStep(task.id, id) }}
=======
      onDelete={() => { if (actions.remove(task.id)) onClose() }} onClose={onClose} onReminderFile={saveReminder} notesRef={notesRef}>
      {props.children}
      {props.geminiKey !== '' && <NotesSuggest suggestion={shown} busy={writing} onAsk={() => { void write() }} onAccept={accept} onDiscard={() => setOffer(null)} />}
      {props.geminiKey !== '' && <CardSuggest card={card} busy={drafting} onAsk={() => { void draft() }} onAccept={addCard} onDiscard={() => setCardOffer(null)} />}
      <StepsEditor task={task} onAdd={(title) => actions.addStep(task.id, title)} onToggle={(id) => { actions.toggleStep(task.id, id) }}
>>>>>>> REPLACE
```
