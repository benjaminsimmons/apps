import { ShareNote } from '../shared/ShareContext.tsx'
import type { JSX, ReactNode } from 'react'
import type { Exercise, Measure, Plan } from './types.ts'
import type { PlanDayView } from './views.ts'
import type { ItemInput } from './planItems.ts'
import { PlanItemForm } from './PlanItemForm.tsx'
import { ExerciseLinks } from './ExerciseLinks.tsx'

export interface PlanEditorProps {
  plan: Plan
  /** `planDays(data, plan)`. */
  days: PlanDayView[]
  /** For the add form (`liveExercises`). */
  exercises: Exercise[]
  measuresFor: (exerciseId: string) => Measure[]
  onActive: (active: boolean) => void
  /** True when the exercise was added. */
  onAdd: (input: ItemInput) => boolean
  onRemove: (itemId: string) => void
  /** Shown last. */
  children?: ReactNode
}

export function PlanEditor(props: PlanEditorProps): JSX.Element {
  return (
    <section className="plan-page" aria-labelledby="view-title">
      <h1 id="view-title">{props.plan.name}</h1>
      <ShareNote of={props.plan.id} />
      <div className="check">
        <input 
          id="plan-active" 
          type="checkbox" 
          checked={props.plan.active} 
          onChange={(e) => props.onActive(e.target.checked)} 
        />
        <label htmlFor="plan-active">Use this plan on the Today page</label>
      </div>
      {props.days.length === 0 ? (
        <p className="empty">No exercises yet. Add the first one below.</p>
      ) : (
        <ol className="plan-week">
          {props.days.map((d) => (
            <li key={d.day} className="plan-weekday">
              <h2>{d.label}</h2>
              <ul className="plan-items">
                {d.items.map((r) => (
                  <li key={r.item.id}>
                    <span className="name">{r.exercise.name}</span>
                    <span className="target">{r.target}</span>
                    <button 
                      type="button" 
                      className="secondary" 
                      aria-label={'Remove ' + r.exercise.name + ' from ' + d.label} 
                      onClick={() => props.onRemove(r.item.id)}
                    >
                      Remove
                    </button>
                    <ExerciseLinks exercise={r.exercise} />
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      )}
      <h2>Add an exercise</h2>
      <PlanItemForm exercises={props.exercises} measuresFor={props.measuresFor} onSave={props.onAdd} />
      {props.children}
    </section>
  )
}
