# planner DetailPanel.tsx

**File:** `src/planner/DetailPanel.tsx`
**Tests:** `tests/planner-DetailPanel.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/tasks.ts`, `src/planner/layouts.ts`, `src/planner/detailDraft.ts`, `src/planner/TitleBox.tsx`, `src/planner/DetailButtons.tsx`, `src/planner/DetailWhenFields.tsx`, `src/planner/DetailNotesFields.tsx`, `src/planner/DetailPlanFields.tsx`, `src/planner/DetailNotesFull.tsx`, `src/planner/customFields.ts`, `src/planner/CustomFieldInput.tsx`

## Purpose
The panel that opens beside the list when a task is picked, as in Microsoft To Do: set a due date (a task due today shows in My Day),
a reminder and a repeat, move it to another list, write notes, and (with the planning extras) set a priority and a Focus plan.
The parent gives it `key={task.id}`, so its fields start again from the task each time another task is opened.

## Interface
```ts
export interface DetailPanelProps {
  task: Task
  lists: PlannerList[]
  plans: FocusPlan[]
  extras: boolean
  onSave: (changes: TaskChanges) => boolean
  onDelete: () => void
  onClose: () => void
  /** Makes the calendar file from the fields as they are now; they are already saved. */
  onReminderFile: (changes: TaskChanges) => void
  children?: ReactNode
  /** True while the phone menu is open over the page, so Tab cannot reach the panel behind it. */
  inert?: boolean
  /** The task layouts; the Layout switcher shows only when there is at least one. */
  layouts?: TaskLayout[]
  /** The layout of the task's list, which the panel opens with; null or left out shows all fields. */
  layoutId?: string | null
}
export function DetailPanel(props: DetailPanelProps): JSX.Element
```

## Rules
- **panel**: a pop-up over the page ("Collapse and shrink tasks doesn't work well. Mayne just pop up a task form that isn't docked") ("Planner: on iPhone, the task details' close button is hidden under the top bar"): an `<aside className="detail" role="dialog" aria-modal="true" aria-labelledby="detail-title" inert={props.inert === true}>` starting with `<div className="detail-top">`, which holds the head and the buttons row (below) so they stay at the top while the fields scroll. The head is `<div className="detail-head">` holding `<h2 id="detail-title">` reading `Task details` and the `Close` button (`type="button"`, `className="secondary"`, calling `close`), so Close sits quietly beside the heading.
- **layout-field-place**: the `<div className="field detail-layout">` is a direct child of the `<aside>`, placed after the `</div>` that closes `<div className="detail-top">` and before `<form className="detail-form">`. It is never inside `detail-top`, which holds only `detail-head` and `detail-buttons`.
- **layout-switch**: when `layouts` has at least one layout, then (after the buttons, before the form) a `<div className="field detail-layout">` with a visible `<label htmlFor="detail-layout">` reading `Layout` and a `<select id="detail-layout">` with the option `''` reading `All fields`, then one `<option value={layout.id}>` per layout showing its name. It starts from `layoutId` when that names one of `layouts`, else `''`. Changing it changes at once which fields the panel shows; it saves nothing, and the list keeps its own layout (Planner: named task screen layouts you can switch).
- **shown-fields**: the panel shows the fields in `shownFields(chosen)` (from `layouts.ts`), where `chosen` is the picked layout or null for `All fields`. `Title` always shows. Each other field shows only when its key is in that list: `List` `list`, `Due date` `due`, `Reminder` `remind`, `Repeat` `repeat`, `Notes` `notes`, `Done when` `doneWhen`, `Priority` `priority`, `Focus plan` `focus`, `Size` `size`, and both `Tokens (estimate)` and `Tokens (actual)` `tokens`; the extras fields still need `extras` too. `children` (the steps) show only when `steps` is in the list. A hidden field keeps its value: its state still starts from the task and `changes()` still includes it, exactly as when it shows, so saving never clears it.
- **groups**: after the Title, the fields are in `DetailWhenFields`, `DetailNotesFields` and, only with `extras`, `DetailPlanFields`, in that order. What is typed is one `draft` (`detailDraft.ts`); `set(part)` changes some of it and clears the saved line.
- **title-box** ("Task text box height should expand and wrap text"): the Title field is a `TitleBox` with the id `detail-title-input`, and always shows.
- **children**: `children` (the steps) come after the form, written exactly `{show('steps') && props.children}`, where `show(field)` is true when `field` is in `shownFields(chosen)`. Never render `props.children` on its own.
- **saved-note**: after `Download reminder` has saved changes, a `<p role="status">` at the end of the form reads `Changes saved.`; it goes again when any field changes.
- **close-saves**: `Close` never loses edits. When any field differs from the task (`changed`), `Close` first calls `onSave(changes())` and calls `onClose` only when that returns true (when it returns false the panel stays open and the page shows why). With nothing changed it just calls `onClose`.
- **no-expand**: there is no Expand or Shrink button and no `expanded` prop: the panel is always the pop-up ("Collapse and shrink tasks doesn't work well. Mayne just pop up a task form that isn't docked").
- **escape**: pressing Escape anywhere inside the `<aside>` does what `Close` does. Do this with React's `onKeyDown={onKeyDown}` prop on the `<aside>` itself; never with `useEffect`, `document.querySelector` or `addEventListener`.
- **leave-saves**: leaving the panel any other way never loses edits either. When the panel goes away (another task is opened, another page is picked, a search is made), if any field differs from what was last saved and the title is not blank, it calls `onSave(changes())` once, as it goes. It does not do this after `Close` or `Escape` already saved or closed, after a delete, or when nothing changed.: `savedJson` state, a `finished` ref and a `saveOnLeave` ref kept current by an effect with no dependency list, called from the cleanup of an effect with `[]`.
- **no-save-button** ("Are save changes buttons required or does close save anyway"): there is no Save changes button: Close, Escape, Enter in the Title box and leaving the panel save. Cancel changes closes without saving. Download reminder saves first, then gives `onReminderFile` the fields as they are now.
- **notes-full**: `Open notes full screen` shows `DetailNotesFull` over the panel, with the same text.
- **custom-fields**: the custom fields the layout shows come after the steps, in a second `<form className="detail-form" aria-label="Custom fields">`, one `CustomFieldInput` each. Putting a field back to its saved text takes it out of the draft.
- **leave-wrong-value**: when leaving saves and the save is refused with custom values in it, the other changes are saved without them, then each custom value on its own, and the wrong ones last so their message shows.

## Out of scope
Validating input (the actions do that and show messages), steps (passed in as children).

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import type { FocusPlan, LayoutField, PlannerList, Task, TaskLayout } from './types.ts'
=======
import type { CustomField, FocusPlan, LayoutField, PlannerList, Task, TaskLayout } from './types.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
import { shownFields } from './layouts.ts'
import { draftChanges, startDraft, type DetailDraft } from './detailDraft.ts'
=======
import { shownFields } from './layouts.ts'
import { customKey, valueText } from './customFields.ts'
import { CustomFieldInput } from './CustomFieldInput.tsx'
import { draftChanges, startDraft, type DetailDraft } from './detailDraft.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
  layoutId?: string | null
}
=======
  layoutId?: string | null
  /** The custom fields, in order. */
  fields?: CustomField[]
}
>>>>>>> REPLACE
<<<<<<< SEARCH
  const changes = (): TaskChanges => draftChanges(draft, props.extras)

=======
  const changes = (): TaskChanges => draftChanges(draft, props.extras)
  const setCustom = (field: CustomField, text: string) => {
    const custom = { ...draft.custom, [field.id]: text }
    // Back to what is saved counts as not changed.
    if (text === valueText(field, props.task.custom?.[field.id])) delete custom[field.id]
    set({ custom })
  }

>>>>>>> REPLACE
<<<<<<< SEARCH
  const shown = shownFields(layoutToUse)
=======
  const shown = shownFields(layoutToUse, props.fields)
  const customFields = (props.fields ?? []).filter((f) => show(customKey(f.id)))
>>>>>>> REPLACE
<<<<<<< SEARCH
      if (!finished.current && JSON.stringify(c) !== savedJson && c.title?.trim() !== '') props.onSave(c)
=======
      if (finished.current || JSON.stringify(c) === savedJson || c.title?.trim() === '') return
      if (props.onSave(c) || c.custom === undefined) return
      // A custom value that cannot be saved must not take the other changes with it: save each on its own, the wrong one last so its message shows.
      const { custom, ...rest } = c
      props.onSave(rest)
      const wrong = Object.entries(custom).filter(([id, value]) => !props.onSave({ custom: { [id]: value } }))
      if (wrong.length > 0) props.onSave({ custom: Object.fromEntries(wrong) })
>>>>>>> REPLACE
<<<<<<< SEARCH

      {notesFull && <DetailNotesFull notes={draft.notes} onChange={(notes) => set({ notes })} onDone={() => setNotesFull(false)} />}
=======

      {customFields.length > 0 && (
        <form className="detail-form" aria-label="Custom fields" onSubmit={handleSubmit}>
          {customFields.map((field) => (
            <CustomFieldInput key={field.id} field={field} saved={props.task.custom?.[field.id]} typed={draft.custom[field.id]} onChange={(text) => setCustom(field, text)} />
          ))}
        </form>
      )}

      {notesFull && <DetailNotesFull notes={draft.notes} onChange={(notes) => set({ notes })} onDone={() => setNotesFull(false)} />}
>>>>>>> REPLACE
```
