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
