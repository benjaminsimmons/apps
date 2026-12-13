# exercise PlanEditor.tsx

**File:** `src/exercise/PlanEditor.tsx`
**Tests:** `tests/exercise-PlanEditor.test.tsx`
**Depends on:** `src/exercise/types.ts`, `src/exercise/views.ts`, `src/exercise/planItems.ts`, `src/exercise/PlanItemForm.tsx`

## Purpose
One plan's page: whether it is in use, its week day by day with each exercise's sets and target, a button to
take an exercise out, and the form to add one. The page puts the plan options and the Gemini box under it
(as `children`).

## Interface
```ts
import type { JSX, ReactNode } from 'react'
import type { Exercise, Measure, Plan } from './types.ts'
import type { PlanDayView } from './views.ts'
import type { ItemInput } from './planItems.ts'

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

export function PlanEditor(props: PlanEditorProps): JSX.Element
```

## Rules
- **heading**: a `<section className="plan-page" aria-labelledby="view-title">` starting with `<h1 id="view-title">` reading the plan's name.
- **in-use**: then `<div className="check">` holding `<input id="plan-active" type="checkbox">`, checked when `plan.active`, and `<label htmlFor="plan-active">` reading `Use this plan on the Today page`. Changing it calls `onActive(event.target.checked)`.
- **empty**: with no days, a `<p className="empty">` reading `No exercises yet. Add the first one below.`
- **week**: otherwise `<ol className="plan-week">` with one `<li className="plan-weekday">` per day, in order, each holding `<h2>` with the day's `label` and `<ul className="plan-items">` with one `<li>` per item: `<span className="name">` with the exercise's name, `<span className="target">` with `target`, and a `type="button"` button with `className="secondary"` reading `Remove`, with `aria-label={'Remove ' + exercise.name + ' from ' + label}`, calling `onRemove(item.id)`.
- **add**: then `<h2>` reading `Add an exercise` and `<PlanItemForm exercises={props.exercises} measuresFor={props.measuresFor} onSave={props.onAdd} />`.
- **children**: `children` comes last in the section.

## Shape
```tsx
import type { JSX, ReactNode } from 'react'
import type { Exercise, Measure, Plan } from './types.ts'
import type { PlanDayView } from './views.ts'
import type { ItemInput } from './planItems.ts'
import { PlanItemForm } from './PlanItemForm.tsx'

export function PlanEditor(props: PlanEditorProps): JSX.Element {
  return (
    <section className="plan-page" aria-labelledby="view-title">
      <h1 id="view-title">{props.plan.name}</h1>
      <div className="check">
        <input id="plan-active" type="checkbox" checked={props.plan.active} onChange={(e) => props.onActive(e.target.checked)} />
        <label htmlFor="plan-active">Use this plan on the Today page</label>
      </div>
      {props.days.length === 0 ? <p className="empty">No exercises yet. Add the first one below.</p> : (
        <ol className="plan-week">
          {props.days.map((d) => (
            <li key={d.day} className="plan-weekday">
              <h2>{d.label}</h2>
              <ul className="plan-items">
                {d.items.map((r) => (
                  <li key={r.item.id}>
                    <span className="name">{r.exercise.name}</span>
                    <span className="target">{r.target}</span>
                    <button type="button" className="secondary" aria-label={'Remove ' + r.exercise.name + ' from ' + d.label} onClick={() => props.onRemove(r.item.id)}>Remove</button>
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
```

## Out of scope
Renaming, copying and deleting the plan (`PlanTools.tsx`), Gemini (`DraftPlan.tsx`).
