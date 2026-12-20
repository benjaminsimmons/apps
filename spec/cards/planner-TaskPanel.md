# planner TaskPanel.tsx

**File:** `src/planner/TaskPanel.tsx`
**Tests:** `tests/planner-TaskPanel.test.tsx`
**Depends on:** `src/shared/driveStore.ts`, `src/planner/DetailPanel.tsx`, `src/planner/types.ts`, `src/planner/actions.ts`, `src/shared/download.ts`, `src/shared/gemini.ts`, `src/planner/views.ts`, `src/planner/layouts.ts`, `src/planner/ics.ts`, `src/planner/suggest.ts`, `src/planner/StepsEditor.tsx`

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

## Out of scope
Choosing which task is open, and what closing does to the address.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { useState, type JSX, type ReactNode } from 'react'
import type { FetchLike } from '../shared/driveStore.ts'
import type { DetailPanelProps } from './DetailPanel.tsx'
import type { PlannerData, Task } from './types.ts'
import type { Actions } from './actions.ts'
import { downloadText } from '../shared/download.ts'
import { askGemini } from '../shared/gemini.ts'
import { liveLists } from './views.ts'
import { layouts, listLayout } from './layouts.ts'
import { reminderIcs } from './ics.ts'
import { parseSteps, stepsPrompt } from './suggest.ts'
import { DetailPanel } from './DetailPanel.tsx'
import { StepsEditor } from './StepsEditor.tsx'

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

/** The open task's details, steps, reminder file and Gemini's suggested steps. */
export function TaskPanel(props: TaskPanelProps): JSX.Element | null {
  const { task, data, actions, onNote, onClose } = props
  const [suggesting, setSuggesting] = useState(false)
  if (task === null) return null

  const suggest = async (wholeList: boolean) => {
    setSuggesting(true)
    try {
      const answer = await askGemini(props.fetchFn, props.geminiKey, stepsPrompt(task, data, wholeList))
      onNote('')
      actions.addSteps(task.id, parseSteps(answer))
    } catch (e) {
      onNote(e instanceof Error ? e.message : String(e))
    } finally {
      setSuggesting(false)
    }
  }
  const saveReminder: DetailPanelProps['onReminderFile'] = (c) => {
    const ics = reminderIcs({ ...task, title: (c.title ?? task.title).trim(), notes: c.notes ?? task.notes, due: c.due ?? null,
      remind: c.remind ?? null, repeat: c.repeat ?? task.repeat, repeatRule: c.repeatRule }, new Date())
    if (ics) downloadText(document, 'planner-reminder.ics', ics, 'text/calendar')
  }
  return (
    <DetailPanel key={task.id} task={task} lists={liveLists(data)} plans={data.plans} extras={data.settings.extras} inert={props.inert}
      layouts={layouts(data)} layoutId={listLayout(data, task.listId)?.id ?? null} onSave={(changes) => actions.save(task.id, changes)}
      onDelete={() => { if (actions.remove(task.id)) onClose() }} onClose={onClose} onReminderFile={saveReminder}>
      {props.children}
      <StepsEditor task={task} onAdd={(title) => actions.addStep(task.id, title)} onToggle={(id) => { actions.toggleStep(task.id, id) }}
        onDelete={(id) => { actions.deleteStep(task.id, id) }} onOrder={(ids) => { actions.orderSteps(task.id, ids) }}
        onMove={data.settings.moveButtons === true ? (id, direction) => { actions.moveStep(task.id, id, direction) } : undefined}
        onSuggest={props.geminiKey === '' ? null : suggest} suggesting={suggesting} />
    </DetailPanel>
  )
}
```
