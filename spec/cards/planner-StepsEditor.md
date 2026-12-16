# planner StepsEditor.tsx

**File:** `src/planner/StepsEditor.tsx`
**Tests:** `tests/planner-StepsEditor.test.tsx`
**Depends on:** `src/planner/types.ts`

## Purpose
The steps of a task, in its details panel: tick them off, delete them, add new ones, and (only when the person has
added a Gemini key) ask Gemini to suggest steps.

## Interface
```ts
import type { JSX } from 'react'
import type { Task } from './types.ts'

export interface StepsEditorProps {
  task: Task
  onAdd: (title: string) => boolean
  onToggle: (stepId: string) => void
  onDelete: (stepId: string) => void
  /** Asks Gemini; `wholeList` is whether the rest of the list goes with the task. */
  onSuggest: ((wholeList: boolean) => void) | null
  suggesting: boolean
}

export function StepsEditor(props: StepsEditorProps): JSX.Element
```

## Rules
- **section**: a `<section className="steps" aria-labelledby="steps-title">` starting with `<h3 id="steps-title">` reading `Steps`.
- **step-list**: a `<ul>` with one `<li>` per step: an `<input type="checkbox" id={'step-' + step.id}>` checked when the step is done, whose `onChange` calls `onToggle(step.id)`; a `<label htmlFor={'step-' + step.id}>` with the step's title; and a `<button type="button">` with `aria-label` `'Delete step: '` + the title, showing `✕`, whose click calls `onDelete(step.id)`.
- **add-step**: a `<form>` with a visible `<label htmlFor="add-step">` reading `Add a step`, `<input id="add-step" type="text" autoComplete="off">` and `<button type="submit">` reading `Add step`. Submitting calls `preventDefault()` and `onAdd(text)`, and empties the input only when that returns true. No `required` attribute.
- **suggest**: only when `onSuggest` is not null, a `<label>` wrapping `<input type="checkbox">` and the text `Use the whole list` (unticked at first, its own state), then a `<button type="button">` that calls `onSuggest(ticked)`, reading `Suggest steps with Gemini`, or `Asking Gemini…` and `disabled` while `suggesting` is true.

## Out of scope
Calling Gemini, reordering steps.
