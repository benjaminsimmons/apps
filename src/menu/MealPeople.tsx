import { useState, type JSX } from 'react'
import type { People } from './people.ts'

export interface MealPeopleProps {
  serves: number | undefined
  cookFor: number | undefined
  /** True when it was saved. */
  onSave: (people: People) => boolean
}

const read = (text: string) => (text.trim() === '' ? null : Number(text))

/** How many the amounts are for, and how many to cook for. Each is saved as it is typed. */
export function MealPeople({ serves, cookFor, onSave }: MealPeopleProps): JSX.Element {
  const [made, setMade] = useState(serves === undefined ? '' : String(serves))
  const [cook, setCook] = useState(cookFor === undefined ? '' : String(cookFor))
  const box = (id: string, label: string, value: string, change: (text: string) => void) => (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} type="number" inputMode="numeric" min={1} max={99} value={value} onChange={(e) => change(e.target.value)} />
    </div>
  )
  return (
    <div className="people">
      {box('meal-serves', 'The amounts are for (people)', made, (text) => { setMade(text); onSave({ serves: read(text), cookFor: read(cook) }) })}
      {serves !== undefined && box('meal-cook-for', 'Cook for (people)', cook, (text) => { setCook(text); onSave({ serves: read(made), cookFor: read(text) }) })}
      {serves !== undefined && cookFor !== undefined && (
        <p className="hint" role="status">
          {`The amounts below and on the shopping list are changed from ${serves} to ${cookFor}. An amount such as "a handful" stays as you typed it, and so does the recipe's text.`}
        </p>
      )}
    </div>
  )
}
