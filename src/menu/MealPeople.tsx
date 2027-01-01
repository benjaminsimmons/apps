import { useState, type JSX } from 'react'
import type { People } from './people.ts'

export interface MealPeopleProps {
  serves: number | undefined
  cookFor: number | undefined
  /** True when it was saved. */
  onSave: (people: People) => boolean
}

interface NumberBoxProps {
  id: string
  label: string
  saved: number | undefined
  onSave: (people: number | null) => void
}

/** Saved on leaving the box or pressing Enter; until something is typed it shows what is saved, also when that changes on another device. */
function NumberBox({ id, label, saved, onSave }: NumberBoxProps): JSX.Element {
  const [typed, setTyped] = useState<string | null>(null)
  const save = () => {
    if (typed === null) return
    setTyped(null)
    const people = typed.trim() === '' ? null : Number(typed)
    if (people !== (saved ?? null)) onSave(people)
  }
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} type="number" inputMode="numeric" min={1} max={99} value={typed ?? saved ?? ''} onChange={(e) => setTyped(e.target.value)}
        onBlur={save} onKeyDown={(e) => { if (e.key === 'Enter') save() }} />
    </div>
  )
}

/** How many the amounts are for, and how many to cook for. */
export function MealPeople({ serves, cookFor, onSave }: MealPeopleProps): JSX.Element {
  return (
    <div className="people">
      <NumberBox id="meal-serves" label="The amounts are for (people)" saved={serves} onSave={(n) => { onSave({ serves: n, cookFor: cookFor ?? null }) }} />
      {serves !== undefined && <NumberBox id="meal-cook-for" label="Cook for (people)" saved={cookFor} onSave={(n) => { onSave({ serves, cookFor: n }) }} />}
      {serves !== undefined && cookFor !== undefined && (
        <p className="hint" role="status">
          {`The amounts below and on the shopping list are changed from ${serves} to ${cookFor}. An amount such as "a handful" stays as you typed it, and so does the recipe's text.`}
        </p>
      )}
    </div>
  )
}
