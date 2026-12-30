import { useState, type JSX, type ReactNode } from 'react'
import type { Ingredient } from './types.ts'
import { blankIngredient, type IngredientInput } from './ingredients.ts'
import { ingredientFacts } from './views.ts'
import { IngredientForm } from './IngredientForm.tsx'

export interface IngredientsEditorProps {
  ingredients: Ingredient[]
  /** The same ingredients with the amounts to show, when they are not as typed. */
  shown?: Ingredient[]
  /** Shop names already used, for the Shop box's suggestions. */
  shops: string[]
  /** Shown when there are no ingredients. */
  empty: string
  /** False leaves out "Check its best-before date". */
  askDate?: boolean
  /** True when the ingredient was added. */
  onAdd: (input: IngredientInput) => boolean
  /** True when the ingredient was saved. */
  onUpdate: (ingredientId: string, input: IngredientInput) => boolean
  onDelete: (ingredientId: string) => void
  /** Shown under the heading, once there are ingredients. */
  children?: ReactNode
}

/** A list of ingredients that can be added to, changed and deleted. */
export function IngredientsEditor(props: IngredientsEditorProps): JSX.Element {
  const { ingredients, shops, askDate, onUpdate, onDelete } = props
  const [editing, setEditing] = useState<string | null>(null)
  const row = (i: Ingredient, at: number) => editing === i.id ? (
    <li key={i.id}>
      <IngredientForm idPrefix="edit-ingredient" shops={shops} submitLabel="Save ingredient" resetOnSave={false} askDate={askDate}
        start={{ name: i.name, amount: i.amount, shop: i.shop, aisle: i.aisle, ...(i.checkDate === undefined ? {} : { checkDate: i.checkDate }) }}
        onSave={(input) => {
          const ok = onUpdate(i.id, input)
          if (ok) setEditing(null)
          return ok
        }} />
      <button type="button" className="secondary" onClick={() => setEditing(null)}>Cancel</button>
    </li>
  ) : (
    <li key={i.id}>
      <span className="name">{i.name}</span>
      <span className="facts">{ingredientFacts(props.shown?.[at] ?? i)}</span>
      <button type="button" className="secondary" aria-label={'Change ' + i.name} onClick={() => setEditing(i.id)}>Change</button>
      <button type="button" className="secondary" aria-label={'Delete ' + i.name} onClick={() => onDelete(i.id)}>Delete</button>
    </li>
  )
  return (
    <>
      <h2>Ingredients</h2>
      {ingredients.length > 0 && props.children}
      {ingredients.length === 0 ? <p className="empty">{props.empty}</p> : <ul className="ingredients">{ingredients.map(row)}</ul>}
      <h2>Add an ingredient</h2>
      <IngredientForm idPrefix="new-ingredient" start={blankIngredient()} shops={shops} submitLabel="Add ingredient" resetOnSave askDate={askDate} onSave={props.onAdd} />
    </>
  )
}
