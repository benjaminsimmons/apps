import { ShareNote } from '../shared/ShareContext.tsx'
import { useState, type JSX, type ReactNode } from 'react'
import type { Ingredient, Meal } from './types.ts'
import { blankIngredient, type IngredientInput } from './meals.ts'
import { cookingIngredients } from './people.ts'
import { ingredientFacts } from './views.ts'
import { IngredientForm } from './IngredientForm.tsx'

export interface MealEditorProps {
  meal: Meal
  /** Shop names already used, for the Shop box's suggestions. */
  shops: string[]
  /** True when the ingredient was added. */
  onAdd: (input: IngredientInput) => boolean
  /** True when the ingredient was saved. */
  onUpdate: (ingredientId: string, input: IngredientInput) => boolean
  onDelete: (ingredientId: string) => void
  /** Shown above the ingredients: the page passes the recipe here. */
  top?: ReactNode
  /** Shown under the Ingredients heading: how many people the amounts are for. */
  people?: ReactNode
  /** The food preferences this meal clashes with, from `clashes` in `./prefs.ts`; none when not given. */
  clashes?: string[]
  children?: ReactNode
}

export function MealEditor(props: MealEditorProps): JSX.Element {
  const [editing, setEditing] = useState<string | null>(null)
  
  const cooking = cookingIngredients(props.meal)
  const row = (i: Ingredient, at: number) => {
    if (editing === i.id) {
      return (
        <li key={i.id}>
          <IngredientForm 
            idPrefix="edit-ingredient" 
            start={{ name: i.name, amount: i.amount, shop: i.shop, aisle: i.aisle, ...(i.checkDate === undefined ? {} : { checkDate: i.checkDate }) }} 
            shops={props.shops}
            submitLabel="Save ingredient" 
            resetOnSave={false}
            onSave={(input) => { 
              const ok = props.onUpdate(i.id, input); 
              if (ok) setEditing(null); 
              return ok 
            }} 
          />
          <button type="button" className="secondary" onClick={() => setEditing(null)}>Cancel</button>
        </li>
      )
    } else {
      return (
        <li key={i.id}>
          <span className="name">{i.name}</span>
          <span className="facts">{ingredientFacts(cooking[at])}</span>
          <button type="button" className="secondary" aria-label={'Change ' + i.name} onClick={() => setEditing(i.id)}>Change</button>
          <button type="button" className="secondary" aria-label={'Delete ' + i.name} onClick={() => props.onDelete(i.id)}>Delete</button>
        </li>
      )
    }
  }

  return (
    <section className="meal" aria-labelledby="view-title">
      <h1 id="view-title">{props.meal.name}</h1>
      <ShareNote of={props.meal.id} />
      <p className="subtitle">
        <a href="#/menu/meals">All meals</a>
      </p>
      
      {props.clashes !== undefined && props.clashes.length > 0 && (
        <p className="clash" role="note">{'Clashes with your food preferences: ' + props.clashes.join(', ') + '.'}</p>
      )}
      
      {props.top}
      
      <h2>Ingredients</h2>
      {props.meal.ingredients.length > 0 && props.people}
      {props.meal.ingredients.length === 0 ? (
        <p className="empty">No ingredients yet. Add what this meal needs below.</p>
      ) : (
        <ul className="ingredients">
          {props.meal.ingredients.map(row)}
        </ul>
      )}
      
      <h2>Add an ingredient</h2>
      <IngredientForm 
        idPrefix="new-ingredient" 
        start={blankIngredient()} 
        shops={props.shops} 
        submitLabel="Add ingredient" 
        resetOnSave={true}
        onSave={props.onAdd} 
      />
      
      {props.children}
    </section>
  )
}
