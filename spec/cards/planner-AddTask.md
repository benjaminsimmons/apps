# planner AddTask.tsx

**File:** `src/planner/AddTask.tsx`
**Tests:** `tests/planner-AddTask.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/TitleBox.tsx`

## Purpose
The always-visible "Add a task" box at the top of each task screen, with a Repeat choice beside it, so a task can
repeat from the moment it is added. Laid out as one row (see `spec/design/DESIGN.md`, Add box).

## Interface
```ts
import type { JSX } from 'react'
import type { Repeat } from './types.ts'

export function AddTask(props: { onAdd: (title: string, repeat: Repeat) => boolean }): JSX.Element
```

## Rules
- **form**: a `<form className="add-task">` holding, in order: a `<div className="field grow">` with a visible `<label htmlFor="add-task">` reading `Add a task` and `<TitleBox id="add-task" value={title} onChange={setTitle} />` (from `./TitleBox.tsx`; it wraps and grows with its text, "Task text box height should expand and wrap text"); a `<div className="field">` with a visible `<label htmlFor="add-repeat">` reading `Repeat` and a `<select id="add-repeat">`; and a `<button type="submit">` reading `Add`. No `required` attribute.
- **repeat-options**: the select's options are, in order, value and text: `none` `Never`, `daily` `Daily`, `weekdays` `Weekdays`, `weekly` `Weekly`, `monthly` `Monthly`, `yearly` `Yearly`. It starts on `none`.
- **submit**: submitting (the button, or Enter in the box) calls `event.preventDefault()` and then `onAdd` with the input's text exactly as typed and the chosen repeat. Example: typing ` Buy milk ` and pressing Enter calls `onAdd(' Buy milk ', 'none')`.
- **no-custom**: there is no `custom` option here; a custom repeat is set in the task's details.
- **clear-on-success**: when `onAdd` returns true the input is emptied and the select goes back to `none`; when it returns false both stay as they were, so the person can fix it.

## Shape
```tsx
<form className="add-task" onSubmit={submit}>
  <div className="field grow">
    <label htmlFor="add-task">Add a task</label>
    <TitleBox id="add-task" value={title} onChange={setTitle} />
  </div>
  <div className="field">
    <label htmlFor="add-repeat">Repeat</label>
    <select id="add-repeat" value={repeat} onChange={(e) => setRepeat(e.target.value as Repeat)}>
      <option value="none">Never</option>
      {/* … the other five options */}
    </select>
  </div>
  <button type="submit">Add</button>
</form>
```

## Out of scope
Showing error messages (the screen does that), due dates.
