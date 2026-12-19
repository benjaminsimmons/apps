# planner DetailPanel.tsx

**File:** `src/planner/DetailPanel.tsx`
**Tests:** `tests/planner-DetailPanel.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/tasks.ts`, `src/planner/estimates.ts`, `src/planner/layouts.ts`, `src/planner/RepeatFields.tsx`, `src/planner/TitleBox.tsx`

## Purpose
The panel that opens beside the list when a task is picked, as in Microsoft To Do: set a due date (a task due today shows in My Day),
a reminder and a repeat, move it to another list, write notes, and (with the planning extras) set a priority and a Focus plan.
The parent gives it `key={task.id}`, so its fields start again from the task each time another task is opened.

## Interface
```ts
import type { JSX, ReactNode } from 'react'
import type { FocusPlan, PlannerList, Task, TaskLayout } from './types.ts'
import type { TaskChanges } from './tasks.ts'

export interface DetailPanelProps {
  task: Task
  lists: PlannerList[]
  plans: FocusPlan[]
  extras: boolean
  onSave: (changes: TaskChanges) => boolean
  onDelete: () => void
  onClose: () => void
  onReminderFile: () => void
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
- **buttons**: then a `<div className="detail-buttons">` holding, all `type="button"`: `Download reminder` with `className="secondary"` calling `onReminderFile`, only when `task.remind` is not null; then `Delete task` with `className="danger"` (or the delete confirmation). `Close` is not in this row; it is in the head, above. There is no My Day button: My Day shows the tasks due today, so a task joins it by its due date (Planner: My Day shows every task due today, as a filter).
- **layout-field-place**: the `<div className="field detail-layout">` is a direct child of the `<aside>`, placed after the `</div>` that closes `<div className="detail-top">` and before `<form className="detail-form">`. It is never inside `detail-top`, which holds only `detail-head` and `detail-buttons`.
- **show-helper**: `show` is written exactly `const show = (field: LayoutField) => shown.includes(field)`, with `LayoutField` imported as a type from `./types.ts` if not already; no `as any` and no `as keyof` cast.
- **layout-switch**: when `layouts` has at least one layout, then (after the buttons, before the form) a `<div className="field detail-layout">` with a visible `<label htmlFor="detail-layout">` reading `Layout` and a `<select id="detail-layout">` with the option `''` reading `All fields`, then one `<option value={layout.id}>` per layout showing its name. It starts from `layoutId` when that names one of `layouts`, else `''`. Changing it changes at once which fields the panel shows; it saves nothing, and the list keeps its own layout (Planner: named task screen layouts you can switch).
- **shown-fields**: the panel shows the fields in `shownFields(chosen)` (from `layouts.ts`), where `chosen` is the picked layout or null for `All fields`. `Title` always shows. Each other field shows only when its key is in that list: `List` `list`, `Due date` `due`, `Reminder` `remind`, `Repeat` `repeat`, `Notes` `notes`, `Done when` `doneWhen`, `Priority` `priority`, `Focus plan` `focus`, `Size` `size`, and both `Tokens (estimate)` and `Tokens (actual)` `tokens`; the extras fields still need `extras` too. `children` (the steps) show only when `steps` is in the list. A hidden field keeps its value: its state still starts from the task and `changes()` still includes it, exactly as when it shows, so saving never clears it.
- **fields**: then a `<form className="detail-form">` with these fields, each with a visible `<label htmlFor>`, each starting from the task's value (null shows as `''`), with no `required` attribute:
  `Title` (`<TitleBox id="detail-title-input">`, see **title-box**), `List` (`<select id="detail-list">`, one `<option value={list.id}>` per list in `lists`, showing its name), `Due date` (`<input id="detail-due" type="date">`), `Reminder` (`<input id="detail-remind" type="datetime-local">`), `Repeat` (`<select id="detail-repeat">` with options `none` `Does not repeat`, `daily` `Every day`, `weekdays` `Every weekday`, `weekly` `Every week`, `monthly` `Every month`, `yearly` `Every year`, `custom` `Custom`), `Notes` (`<textarea id="detail-notes">`), then `Done when` (`<input id="detail-done-when" type="text">`, from `task.doneWhen ?? ''`) (#329 (Planner: a Done when field on tasks, and keep fields it does not know)).
- **title-box** ("Task text box height should expand and wrap text"): the Title field is exactly `<TitleBox id="detail-title-input" value={title} onChange={(v) => { setTitle(v); setSaved(false) }} />`, with `import { TitleBox } from './TitleBox.tsx'`.
- **custom-repeat** ("Add a custom repeat schedule eg  every x days. Or every mon wed fri"): beside the `repeat` state, `const [rule, setRule] = useState<RepeatRule>(props.task.repeatRule ?? { every: 1, unit: 'weeks', days: [] })`, with `RepeatRule` and `Repeat` imported as types from `./types.ts`. The Repeat select's `onChange` is `(e) => { setRepeat(e.target.value as Repeat); setSaved(false) }`. Straight after the select, inside the same `show('repeat')` block: `{repeat === 'custom' && <RepeatFields rule={rule} onChange={(r) => { setRule(r); setSaved(false) }} />}`, with `import { RepeatFields } from './RepeatFields.tsx'`. In `changes()`, straight after `c` is made: `if (repeat === 'custom') c.repeatRule = rule`. These and the Title field are the only edits; leave everything else in the file as it is.
- **extras-fields**: only when `extras` is true, after Notes: `Priority` (`<select id="detail-priority">`: `''` `No priority`, `high` `High`, `medium` `Medium`, `low` `Low`) and `Focus plan` (`<select id="detail-focus">`: `''` `Not in a Focus plan`, then one option per plan in `plans` that is not finished and not deleted, showing its name), then `Size` (`<select id="detail-estimate">`: `''` `Not sized`, then one option per entry of `SIZES` from `estimates.ts`, `value={size}` showing its `label`; starting from `task.estimate ?? ''`), `Tokens (estimate)` (`<input id="detail-tokens" type="text" inputMode="decimal">`, starting from `formatTokens(task.tokenEstimate)` when the task has one, else `''`) and `Tokens (actual)` (`<input id="detail-tokens-actual" type="text" inputMode="decimal">`, the same from `task.tokensActual`).
- **save**: the form ends with `<button type="submit">` reading `Save changes`. Submitting calls `preventDefault()` and `onSave` with `{ title, listId, due, remind, repeat, notes, doneWhen }` from the fields, where an empty due date or reminder becomes null; when `extras` is true it also includes `priority`, `focusId` (an empty Focus plan becomes null), `estimate` (empty becomes null), and `tokenEstimate` and `tokensActual` as the text typed (the text is read when it is saved, so a mistake shows as the page's message).
- **children**: `children` (the steps) come after the form, written exactly `{show('steps') && props.children}`, where `show(field)` is true when `field` is in `shownFields(chosen)`. Never render `props.children` on its own.
- **saved-note**: after `Save changes` when `onSave` returns true, a `<p role="status">` at the end of the form reads `Changes saved.`; it goes again when any field changes.
- **close-saves**: `Close` never loses edits. When any field differs from the task (compare `JSON.stringify(changes())` with `JSON.stringify(start)` as in the Shape), `Close` first calls `onSave(changes())` and calls `onClose` only when that returns true (when it returns false the panel stays open and the page shows why). With nothing changed it just calls `onClose`.
- **no-expand**: there is no Expand or Shrink button and no `expanded` prop: the panel is always the pop-up ("Collapse and shrink tasks doesn't work well. Mayne just pop up a task form that isn't docked").
- **notes**: ("The notes section on tasks should auto expand up to a limit") the Notes box grows with its text up to about 20 lines, then scrolls (`rows` from the line count, and the `notes-box` style), and `Open notes full screen` opens the notes in a full-screen editor over everything, with `Done` (and Escape) going back to the panel with the same text; Escape there does not close the panel. Written exactly as in the Shape.
- **escape**: pressing Escape anywhere inside the `<aside>` does what `Close` does. Do this with React's `onKeyDown={onKeyDown}` prop on the `<aside>` itself, exactly as in the Shape; never with `useEffect`, `document.querySelector` or `addEventListener`.
- **leave-saves**: leaving the panel any other way never loses edits either. When the panel goes away (another task is opened, another page is picked, a search is made), if any field differs from what was last saved and the title is not blank, it calls `onSave(changes())` once, as it goes. It does not do this after `Close` or `Escape` already saved or closed, after a delete, or when nothing changed. Built exactly as in the Shape: a `savedJson` ref, a `finished` ref and a `saveOnLeave` ref kept current by an effect with no dependency list, called from the cleanup of an effect with `[]`.
- **delete-confirm**: `Delete task` does not delete at once. It is replaced by a `<p>` reading `Delete this task? This cannot be undone.`, a `type="button"` button `Yes, delete this task` with `className="danger"` that calls `onDelete`, and a `type="button"` button `Keep it` with `className="secondary"` that brings `Delete task` back.

## Shape
```tsx
const changes = (): TaskChanges => {
  const c: TaskChanges = { title, listId, due: due === '' ? null : due, remind: remind === '' ? null : remind, repeat, notes, doneWhen }
  if (repeat === 'custom') c.repeatRule = rule
  if (props.extras) {
    c.priority = priority; c.focusId = focusId === '' ? null : focusId
    c.estimate = estimate === '' ? null : estimate; c.tokenEstimate = tokens; c.tokensActual = tokensActual
  }
  return c
}
// `start` is worked out once, from the task, exactly as `changes()` would give it before any edit:
const [start] = useState(() => JSON.stringify(changes()))
const savedJson = useRef(start)   // what the task holds now, as JSON
const finished = useRef(false)    // true once Close, Escape or a delete has run
const saveOnLeave = useRef(() => {})
useEffect(() => {
  saveOnLeave.current = () => {
    const c = changes()
    if (!finished.current && JSON.stringify(c) !== savedJson.current && c.title.trim() !== '') props.onSave(c)
  }
})
useEffect(() => () => saveOnLeave.current(), [])
const close = () => {
  const c = changes()
  if (JSON.stringify(c) === savedJson.current) { finished.current = true; props.onClose(); return }
  if (props.onSave(c)) { savedJson.current = JSON.stringify(c); finished.current = true; props.onClose() }
}
// On submit, when onSave(changes()) returns true: savedJson.current = JSON.stringify(changes()) and setSaved(true).
// `Yes, delete this task`: onClick={() => { finished.current = true; props.onDelete() }}
const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') close() }
// <aside className="detail" role="dialog" aria-modal="true" aria-labelledby="detail-title" inert={props.inert === true} onKeyDown={onKeyDown}>
<div className="detail-top">
<div className="detail-head">
  <h2 id="detail-title">Task details</h2>
  <button type="button" className="secondary" onClick={close}>Close</button>
</div>
<div className="detail-buttons">
{props.task.remind !== null && <button type="button" className="secondary" onClick={props.onReminderFile}>Download reminder</button>}
{confirming ? (
  <>
    <p>Delete this task? This cannot be undone.</p>
    <button type="button" className="danger" onClick={() => { finished.current = true; props.onDelete() }}>Yes, delete this task</button>
    <button type="button" className="secondary" onClick={() => setConfirming(false)}>Keep it</button>
  </>
) : (
  <button type="button" className="danger" onClick={() => setConfirming(true)}>Delete task</button>
)}
</div>
</div>
```
The Notes field is exactly this, with `const [notesFull, setNotesFull] = useState(false)` beside the other states (#notes rule):
```tsx
<label htmlFor="detail-notes">Notes</label>
<textarea id="detail-notes" className="notes-box" rows={Math.min(20, Math.max(3, notes.split('\n').length + 1))}
  value={notes} onChange={(e) => { setNotes(e.target.value); setSaved(false) }} />
<button type="button" className="secondary notes-open" onClick={() => setNotesFull(true)}>Open notes full screen</button>
```
and, last inside the `<aside>`, after the form:
```tsx
{notesFull && (
  <div className="notes-full" role="dialog" aria-label="Notes"
    onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setNotesFull(false) } }}>
    <textarea aria-label="Notes, full screen" autoFocus value={notes} onChange={(e) => { setNotes(e.target.value); setSaved(false) }} />
    <button type="button" className="notes-done" onClick={() => setNotesFull(false)}>Done</button>
  </div>
)}
```
The three estimate fields are field states like the others: `const [estimate, setEstimate] = useState<Size | ''>(task.estimate ?? '')`, `const [tokens, setTokens] = useState(task.tokenEstimate !== undefined ? formatTokens(task.tokenEstimate) : '')` and `const [tokensActual, setTokensActual]` the same from `task.tokensActual`; each `onChange` also sets `saved` back to false.
`useState` reads `changes()` only on the first render, because the function form runs once; `changes` is declared before it, after the field states.
Imports from React: `import { useEffect, useRef, useState, type JSX, type KeyboardEvent, type ReactNode } from 'react'`. A saved note uses `const [saved, setSaved] = useState(false)`, set to true when `onSave` returns true on submit and back to false in every field's `onChange`.

## Out of scope
Validating input (the actions do that and show messages), steps (passed in as children).
