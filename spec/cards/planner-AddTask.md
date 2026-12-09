# planner AddTask.tsx

**File:** `src/planner/AddTask.tsx`
**Tests:** `tests/planner-AddTask.test.tsx`
**Depends on:** none

## Purpose
The always-visible "Add a task" box at the top of each task screen, as in Microsoft To Do.

## Interface
```ts
import type { JSX } from 'react'

export function AddTask(props: { onAdd: (title: string) => boolean }): JSX.Element
```

## Rules
- **form**: a `<form className="add-task">` holding a visible `<label htmlFor="add-task">` reading `Add a task`, an `<input id="add-task" type="text" autoComplete="off">`, and a `<button type="submit">` reading `Add`. No `required` attribute.
- **submit**: submitting (the button, or Enter in the input) calls `event.preventDefault()` and then `onAdd` with the input's text exactly as typed.
- **clear-on-success**: when `onAdd` returns true the input is emptied; when it returns false the text stays, so the person can fix it.

## Out of scope
Showing error messages (the screen does that), due dates.
