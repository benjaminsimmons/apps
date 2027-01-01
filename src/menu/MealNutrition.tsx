import { useRef, useState } from 'react'
import type { FormEvent, JSX } from 'react'
import { NUTRITION_FIELDS, nutritionFrom } from './nutrition.ts'
import type { Nutrition } from './types.ts'

export interface MealNutritionProps {
  /** The meal's numbers for one serving, or undefined when it has none. */
  nutrition: Nutrition | undefined
  /** True when the numbers were saved. */
  onSave: (nutrition: Nutrition) => boolean
  /** Asks Gemini to estimate the numbers. Null when there is no Gemini key. */
  estimate: (() => Promise<Nutrition>) | null
}

/** What is typed in each box. */
type Typed = Record<keyof Nutrition, string>

/** The boxes filled from `nutrition`; one it has no number for keeps what it had in `before`, or is blank. */
function typedFrom(nutrition: Nutrition | undefined, before?: Typed): Typed {
  const text = (key: keyof Nutrition) => nutrition?.[key]?.toString() ?? before?.[key] ?? ''
  return { calories: text('calories'), protein: text('protein'), carbs: text('carbs'), fibre: text('fibre') }
}

/** A meal's nutrition for one serving: what is saved, and a form to type it in or have Gemini estimate it. */
export function MealNutrition({ nutrition, onSave, estimate }: MealNutritionProps): JSX.Element {
  const [editing, setEditing] = useState(false)
  const [typed, setTyped] = useState(() => typedFrom(nutrition))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  /** Goes up each time the form is opened or closed, so an answer asked for before then is ignored. */
  const opening = useRef(0)

  const show = (open: boolean) => {
    opening.current += 1
    setTyped(typedFrom(nutrition))
    setBusy(false)
    setError('')
    setEditing(open)
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (onSave(nutritionFrom((key) => (typed[key].trim() === '' ? undefined : Number(typed[key]))))) show(false)
  }

  const ask = async (from: () => Promise<Nutrition>) => {
    const asked = opening.current
    setError('')
    setBusy(true)
    try {
      const found = await from()
      if (asked !== opening.current) return
      setTyped((before) => typedFrom(found, before))
    } catch (e) {
      if (asked !== opening.current) return
      setError(e instanceof Error ? e.message : String(e))
    }
    setBusy(false)
  }

  const saved = NUTRITION_FIELDS.flatMap(({ key, name, unit }) => {
    const value = nutrition?.[key]
    return value === undefined ? [] : [`${name}: ${value} ${unit}`]
  })
  return (
    <section className="nutrition" aria-labelledby="nutrition-title">
      <h2 id="nutrition-title">Nutrition</h2>
      {editing ? (
        <form className="ingredient-form" onSubmit={handleSubmit}>
          <p className="hint" id="nutrition-hint">For one serving. Gemini's numbers are estimates, so check them.</p>
          {NUTRITION_FIELDS.map(({ key, name, unit }) => (
            <div className="field" key={key}>
              <label htmlFor={'nutrition-' + key}>{`${name} (${unit})`}</label>
              <input id={'nutrition-' + key} type="text" inputMode="decimal" autoComplete="off" aria-describedby="nutrition-hint" disabled={busy}
                value={typed[key]} onChange={(e) => setTyped({ ...typed, [key]: e.target.value })} />
            </div>
          ))}
          {estimate !== null && (
            <button type="button" className="secondary" disabled={busy} onClick={() => { void ask(estimate) }}>
              {busy ? 'Estimating…' : 'Estimate with Gemini'}
            </button>
          )}
          {error !== '' && <p role="alert">{error}</p>}
          <button type="submit" disabled={busy}>Save nutrition</button>
          <button type="button" onClick={() => { show(false) }}>Cancel</button>
        </form>
      ) : (
        <>
          {saved.length === 0 ? <p className="empty">No nutrition yet.</p> : <ul>{saved.map((line) => <li key={line}>{line}</li>)}</ul>}
          <button type="button" onClick={() => { show(true) }}>{saved.length === 0 ? 'Add nutrition' : 'Change nutrition'}</button>
        </>
      )}
    </section>
  )
}
