# planner TaskPanel.tsx

**File:** `src/planner/TaskPanel.tsx`
**Tests:** `tests/planner-TaskPanel.test.tsx`
**Depends on:** `src/shared/driveStore.ts`, `src/planner/DetailPanel.tsx`, `src/planner/types.ts`, `src/planner/actions.ts`, `src/shared/download.ts`, `src/shared/gemini.ts`, `src/planner/views.ts`, `src/planner/layouts.ts`, `src/planner/ics.ts`, `src/planner/suggest.ts`, `src/planner/StepsEditor.tsx`, `src/planner/customFields.ts`, `src/shared/attachContext.ts`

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
- **custom-fields**: passes `fields={liveFields(data)}`.
- **attachments**: the `DetailPanel` sits in `<AttachmentKeyContext.Provider value={{ id: task.id, title: task.title }}>` (from `src/shared/attachContext.ts`), so attachment fields use that task's folder.

## Out of scope
Choosing which task is open, and what closing does to the address.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { StepsEditor } from './StepsEditor.tsx'

=======
import { StepsEditor } from './StepsEditor.tsx'
import { AttachmentKeyContext } from '../shared/attachContext.ts'

>>>>>>> REPLACE
<<<<<<< SEARCH
  return (
    <DetailPanel key={task.id} task={task} lists={liveLists(data)} plans={data.plans} fields={liveFields(data)} extras={data.settings.extras} inert={props.inert}
=======
  return (
    // Attachment fields keep their files in a folder named after this task.
    <AttachmentKeyContext.Provider value={{ id: task.id, title: task.title }}>
    <DetailPanel key={task.id} task={task} lists={liveLists(data)} plans={data.plans} fields={liveFields(data)} extras={data.settings.extras} inert={props.inert}
>>>>>>> REPLACE
<<<<<<< SEARCH
    </DetailPanel>
  )
=======
    </DetailPanel>
    </AttachmentKeyContext.Provider>
  )
>>>>>>> REPLACE
```
