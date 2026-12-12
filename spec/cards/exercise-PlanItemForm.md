# exercise PlanItemForm.tsx

**File:** `src/exercise/PlanItemForm.tsx`
**Tests:** `tests/exercise-PlanItemForm.test.tsx`
**Depends on:** `src/exercise/types.ts`, `src/exercise/planItems.ts`, `src/exercise/views.ts`

## Purpose
Adding an exercise to a plan: the day, the exercise, how many sets, and a target for each thing the exercise
counts. The target boxes change with the exercise picked, because each exercise type counts different things.

## Interface
```ts
import type { JSX } from 'react'
import type { Exercise, Measure } from './types.ts'
import type { ItemInput } from './planItems.ts'

export interface PlanItemFormProps {
  /** The live exercises, in order (`liveExercises`). */
  exercises: Exercise[]
  /** What an exercise counts (`measuresOf`). */
  measuresFor: (exerciseId: string) => Measure[]
  /** True when the exercise was added. */
  onSave: (input: ItemInput) => boolean
}

export function PlanItemForm(props: PlanItemFormProps): JSX.Element
```

## Rules
- **no-exercises**: with no exercises, only `<p className="empty">` reading `Add exercises under ` followed by `<a href="#/exercise/library">Exercises</a>` and ` first.`
- **form**: otherwise a `<form className="item-form">` holding a `<div className="field">` per box, each with a visible `<label htmlFor>`, then `<button type="submit">` reading `Add to plan`, exactly as in the Shape. No `required` attribute.
- **fields**: `Day` (`<select id="item-day">`, one `<option value={d}>` per `WEEKDAYS` showing `WEEKDAY_LABELS[d]`, starting at `mon`); `Exercise` (`<select id="item-exercise">`, one `<option value={e.id}>` per exercise showing its name, starting at the first); `Sets` (`<input id="item-sets" type="text" inputMode="numeric" autoComplete="off">` starting at `2`); then one target box per measure of the picked exercise, in order: label `'Target ' + MEASURE_LABELS[m].toLowerCase()` (for example `Target reps`), `<input id={'item-target-' + m} type="text" inputMode="decimal" autoComplete="off">`, starting empty.
- **switch**: picking another exercise empties every target box and shows that exercise's measures.
- **save**: submitting calls `preventDefault()` and `onSave({ day, exerciseId, sets: Number(setsText.trim()), target })`, where `target` holds, for each shown measure whose box is not empty once trimmed, `Number(text.replace(',', '.'))`. Example: Chair squat, sets `2`, `Target reps` `10` gives `{ day: 'mon', exerciseId: 'squat', sets: 2, target: { reps: 10 } }`.
- **keep**: when `onSave` returns true the target boxes are emptied and the day, exercise and sets stay, so several can be added in a row; when it returns false everything typed stays.

## Shape
```tsx
import { useState, type FormEvent, type JSX } from 'react'
import { MEASURE_LABELS, WEEKDAYS, WEEKDAY_LABELS, type Amounts, type Exercise, type Measure, type Weekday } from './types.ts'
import type { ItemInput } from './planItems.ts'

export function PlanItemForm(props: PlanItemFormProps): JSX.Element {
  const [day, setDay] = useState<Weekday>('mon')
  const [exerciseId, setExerciseId] = useState(props.exercises.length > 0 ? props.exercises[0].id : '')
  const [sets, setSets] = useState('2')
  const [targets, setTargets] = useState<Partial<Record<Measure, string>>>({})
  const measures = props.measuresFor(exerciseId)
  const submit = (event: FormEvent) => {
    event.preventDefault()
    const target: Amounts = {}
    for (const m of measures) {
      const text = (targets[m] ?? '').trim()
      if (text !== '') target[m] = Number(text.replace(',', '.'))
    }
    if (props.onSave({ day, exerciseId, sets: Number(sets.trim()), target })) setTargets({})
  }
  if (props.exercises.length === 0) return <p className="empty">Add exercises under <a href="#/exercise/library">Exercises</a> first.</p>
  return (
    <form className="item-form" onSubmit={submit}>
      <div className="field">
        <label htmlFor="item-day">Day</label>
        <select id="item-day" value={day} onChange={(e) => setDay(e.target.value as Weekday)}>
          {WEEKDAYS.map((d) => <option key={d} value={d}>{WEEKDAY_LABELS[d]}</option>)}
        </select>
      </div>
      <div className="field">
        <label htmlFor="item-exercise">Exercise</label>
        <select id="item-exercise" value={exerciseId} onChange={(e) => { setExerciseId(e.target.value); setTargets({}) }}>
          {props.exercises.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
        </select>
      </div>
      <div className="field">
        <label htmlFor="item-sets">Sets</label>
        <input id="item-sets" type="text" inputMode="numeric" autoComplete="off" value={sets} onChange={(e) => setSets(e.target.value)} />
      </div>
      {measures.map((m) => (
        <div key={m} className="field">
          <label htmlFor={'item-target-' + m}>{'Target ' + MEASURE_LABELS[m].toLowerCase()}</label>
          <input id={'item-target-' + m} type="text" inputMode="decimal" autoComplete="off" value={targets[m] ?? ''} onChange={(e) => setTargets({ ...targets, [m]: e.target.value })} />
        </div>
      ))}
      <button type="submit">Add to plan</button>
    </form>
  )
}
```
All hooks come before the early return, so they run on every render.

## Out of scope
Checking the values (the data module does that and the page shows its message).
