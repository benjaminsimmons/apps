import { useState, type FormEvent, type JSX } from 'react'
import { MEASURE_LABELS, SECONDS_HINT, WEEKDAYS, WEEKDAY_LABELS, type Amounts, type Exercise, type Measure, type Weekday } from './types.ts'
import type { ItemInput } from './planItems.ts'

export interface PlanItemFormProps {
  /** The live exercises, in order (`liveExercises`). */
  exercises: Exercise[]
  /** What an exercise counts (`measuresOf`). */
  measuresFor: (exerciseId: string) => Measure[]
  /** True when the exercise was added. */
  onSave: (input: ItemInput) => boolean
}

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
      {measures.includes('seconds') && <p className="hint">{SECONDS_HINT}</p>}
      <button type="submit">Add to plan</button>
    </form>
  )
}
