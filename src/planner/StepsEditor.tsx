import { useState } from 'react'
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

export function StepsEditor(props: StepsEditorProps): JSX.Element {
  const [newStepTitle, setNewStepTitle] = useState('')
  const [useWholeList, setUseWholeList] = useState(false)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (props.onAdd(newStepTitle)) {
      setNewStepTitle('')
    }
  }

  return (
    <section className="steps" aria-labelledby="steps-title">
      <h3 id="steps-title">Steps</h3>
      <ul>
        {props.task.steps.map((step) => (
          <li key={step.id}>
            <input
              type="checkbox"
              id={'step-' + step.id}
              checked={step.done}
              onChange={() => props.onToggle(step.id)}
            />
            <label htmlFor={'step-' + step.id}>{step.title}</label>
            <button
              type="button"
              aria-label={`Delete step: ${step.title}`}
              onClick={() => props.onDelete(step.id)}
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={handleSubmit}>
        <label htmlFor="add-step">Add a step</label>
        <input
          id="add-step"
          type="text"
          autoComplete="off"
          value={newStepTitle}
          onChange={(e) => setNewStepTitle(e.target.value)}
        />
        <button type="submit">Add step</button>
      </form>
      {props.onSuggest && (
        <>
          <label>
            <input
              type="checkbox"
              checked={useWholeList}
              onChange={() => setUseWholeList(!useWholeList)}
            />
            Use the whole list
          </label>
          <button
            type="button"
            onClick={() => props.onSuggest!(useWholeList)}
            disabled={props.suggesting}
          >
            {props.suggesting ? 'Asking Gemini…' : 'Suggest steps with Gemini'}
          </button>
        </>
      )}
    </section>
  )
}
