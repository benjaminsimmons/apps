import type { JSX, FormEvent } from 'react'
import type { Task } from './types.ts'

export interface StepsEditorProps {
  task: Task
  onAdd: (title: string) => boolean
  onToggle: (stepId: string) => void
  onDelete: (stepId: string) => void
  onSuggest: (() => void) | null
  suggesting: boolean
}

export function StepsEditor(props: StepsEditorProps): JSX.Element {
  const { task, onAdd, onToggle, onDelete, onSuggest, suggesting } = props
  
  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const input = form.elements.namedItem('step-title') as HTMLInputElement
    const title = input.value.trim()
    if (title && onAdd(title)) {
      input.value = ''
    }
  }

  return (
    <section className="steps" aria-labelledby="steps-title">
      <h3 id="steps-title">Steps</h3>
      <ul>
        {task.steps.map(step => (
          <li key={step.id}>
            <input
              type="checkbox"
              id={'step-' + step.id}
              checked={step.done}
              onChange={() => onToggle(step.id)}
            />
            <label htmlFor={'step-' + step.id}>{step.title}</label>
            <button
              type="button"
              aria-label={`Delete step: ${step.title}`}
              onClick={() => onDelete(step.id)}
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={handleSubmit}>
        <label htmlFor="add-step">Add a step</label>
        <input id="add-step" type="text" name="step-title" autoComplete="off" />
        <button type="submit">Add step</button>
      </form>
      {onSuggest && (
        <button
          type="button"
          onClick={onSuggest}
          disabled={suggesting}
        >
          {suggesting ? 'Asking Gemini…' : 'Suggest steps with Gemini'}
        </button>
      )}
    </section>
  )
}
