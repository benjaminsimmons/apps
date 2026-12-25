import { useState } from 'react'
import type { JSX } from 'react'
import type { Task } from './types.ts'
import { useDragOrder } from './useDragOrder.ts'

export interface StepsEditorProps {
  task: Task
  onAdd: (title: string) => boolean
  onToggle: (stepId: string) => void
  onDelete: (stepId: string) => void
  /** Moves a step one place up or down. */
  onMove?: (stepId: string, direction: 'up' | 'down') => void
  /** Saves a new order for the steps after a drag. */
  onOrder?: (ids: string[]) => void
  /** Asks Gemini; `wholeList` is whether the rest of the list goes with the task. */
  onSuggest: ((wholeList: boolean) => void) | null
  suggesting: boolean
}

export function StepsEditor(props: StepsEditorProps): JSX.Element {
  const [newStepTitle, setNewStepTitle] = useState('')
  const [useWholeList, setUseWholeList] = useState(false)
  const drag = useDragOrder(props.task.steps.map((s) => s.id), (ids) => { props.onOrder?.(ids) }, 'step')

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
        {props.task.steps.map((step, i) => {
          const isDraggable = props.onOrder !== undefined
          const liProps = {}
          if (isDraggable) {
            Object.assign(liProps, drag.rowProps(step.id))
            if (drag.over === step.id && drag.dragging !== step.id) {
              ;(liProps as { className?: string }).className = 'drop-target'
            }
          }
          
          return (
            <li
              key={step.id}
              {...liProps}
            >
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
              {props.onMove && (
                <>
                  {i > 0 && (
                    <button
                      type="button"
                      className="move"
                      aria-label={`Move up: ${step.title}`}
                      onClick={() => props.onMove?.(step.id, 'up')}
                    >
                      ↑
                    </button>
                  )}
                  {i < props.task.steps.length - 1 && (
                    <button
                      type="button"
                      className="move"
                      aria-label={`Move down: ${step.title}`}
                      onClick={() => props.onMove?.(step.id, 'down')}
                    >
                      ↓
                    </button>
                  )}
                </>
              )}
            </li>
          )
        })}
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
            onClick={() => props.onSuggest?.(useWholeList)}
            disabled={props.suggesting}
          >
            {props.suggesting ? 'Asking Gemini…' : 'Suggest steps with Gemini'}
          </button>
        </>
      )}
    </section>
  )
}
