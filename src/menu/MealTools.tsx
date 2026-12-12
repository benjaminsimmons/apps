import { useState, type FormEvent, type JSX } from 'react'
import type { Meal } from './types.ts'

export interface MealToolsProps {
  meal: Meal
  /** True when the new name was saved. */
  onRename: (name: string) => boolean
  onDelete: () => void
}

export function MealTools(props: MealToolsProps): JSX.Element {
  const [name, setName] = useState(props.meal.name)
  const [saved, setSaved] = useState(false)
  const [confirming, setConfirming] = useState(false)

  const rename = (event: FormEvent) => {
    event.preventDefault()
    setSaved(props.onRename(name))
  }

  return (
    <details className="list-tools">
      <summary>Meal options</summary>
      <form className="list-rename" onSubmit={rename}>
        <div className="field grow">
          <label htmlFor="meal-name">Meal name</label>
          <input
            id="meal-name"
            type="text"
            autoComplete="off"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <button type="submit">Save name</button>
      </form>
      {saved && <p role="status">Name saved.</p>}
      <div className="list-delete">
        {confirming ? (
          <>
            <p>Delete this meal? It is also taken out of this week.</p>
            <button type="button" className="danger" onClick={props.onDelete}>Yes, delete this meal</button>
            <button type="button" className="secondary" onClick={() => setConfirming(false)}>Keep it</button>
          </>
        ) : (
          <button type="button" className="danger" onClick={() => setConfirming(true)}>Delete meal</button>
        )}
      </div>
    </details>
  )
}
