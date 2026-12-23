# planner ReleaseNoteForm.tsx

**File:** `src/planner/ReleaseNoteForm.tsx`
**Tests:** `tests/planner-ReleaseNoteForm.test.tsx`
**Depends on:** none

## Purpose
A small fold-out form under a task on the sprint review, to write or change that task's release note
("Planner: a sprint review page for a Focus plan").

## Interface
```ts
import type { JSX } from 'react'

export interface ReleaseNoteFormProps {
  taskId: string
  /** The task's title, named in the box's label and the button's name. */
  title: string
  /** The saved release note; '' when there is none. */
  note: string
  /** Saves the note as typed; true when it was saved. */
  onSave: (taskId: string, note: string) => boolean
}

export function ReleaseNoteForm(props: ReleaseNoteFormProps): JSX.Element
```

## Rules
- **summary**: a `<details className="release-note">` whose `<summary>` reads `Write a release note` when `note` is `''`, and `Change the release note` otherwise.
- **form**: inside it a `<form>` with `<label htmlFor={'release-note-' + taskId}>` reading `Release note` followed by `<span className="sr-only">{': ' + title}</span>` (so the box is named `Release note: <title>`), a `<textarea id={'release-note-' + taskId} name="note" rows={2}>` starting at `note`, and `<button type="submit" aria-label={'Save release note: ' + title}>` showing `Save release note`. No `maxLength`, `required` or other browser validation attributes: `tasks.ts` checks the length and the page shows its message.
- **save**: submitting calls `preventDefault()` and `onSave(taskId, the box's text)`; when that returns true a `<p role="status">` reading `Release note saved.` shows in the form, until the form next changes. When it returns false, no status shows.

## Shape
```tsx
const [saved, setSaved] = useState(false)
const id = 'release-note-' + props.taskId
return (
  <details className="release-note">
    <summary>{props.note === '' ? 'Write a release note' : 'Change the release note'}</summary>
    <form onChange={() => { setSaved(false) }} onSubmit={(e) => {
      e.preventDefault()
      const text = new FormData(e.currentTarget).get('note')
      if (props.onSave(props.taskId, typeof text === 'string' ? text : '')) setSaved(true)
    }}>
      <label htmlFor={id}>Release note<span className="sr-only">{': ' + props.title}</span></label>
      <textarea id={id} name="note" rows={2} defaultValue={props.note} />
      <button type="submit" aria-label={'Save release note: ' + props.title}>Save release note</button>
      {saved && <p role="status">Release note saved.</p>}
    </form>
  </details>
)
```
(`useState` comes from `react`.)

## Out of scope
Checking the note's length, and any message when saving fails: `tasks.ts` and the page's message do that.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { useState, type JSX } from 'react'

export interface ReleaseNoteFormProps {
  taskId: string
  /** The task's title, named in the box's label and the button's name. */
  title: string
  /** The saved release note; '' when there is none. */
  note: string
  /** Saves the note as typed; true when it was saved. */
  onSave: (taskId: string, note: string) => boolean
}

/** A fold-out form to write or change a task's release note on the sprint review. */
export function ReleaseNoteForm(props: ReleaseNoteFormProps): JSX.Element {
  const [saved, setSaved] = useState(false)
  const id = 'release-note-' + props.taskId
  return (
    <details className="release-note">
      <summary>{props.note === '' ? 'Write a release note' : 'Change the release note'}</summary>
      <form
        onChange={() => {
          setSaved(false)
        }}
        onSubmit={(e) => {
          e.preventDefault()
          const text = new FormData(e.currentTarget).get('note')
          if (props.onSave(props.taskId, typeof text === 'string' ? text : '')) setSaved(true)
        }}
      >
        <label htmlFor={id}>
          Release note<span className="sr-only">{': ' + props.title}</span>
        </label>
        <textarea id={id} name="note" rows={2} defaultValue={props.note} />
        <button type="submit" aria-label={'Save release note: ' + props.title}>
          Save release note
        </button>
        {saved && <p role="status">Release note saved.</p>}
      </form>
    </details>
  )
}
```
