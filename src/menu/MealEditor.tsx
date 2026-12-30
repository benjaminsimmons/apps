import { ShareNote } from '../shared/ShareContext.tsx'
import type { JSX, ReactNode } from 'react'
import type { Meal } from './types.ts'
import type { IngredientInput } from './ingredients.ts'
import { cookingIngredients } from './people.ts'
import { IngredientsEditor } from './IngredientsEditor.tsx'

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
      
      <IngredientsEditor ingredients={props.meal.ingredients} shown={cookingIngredients(props.meal)} shops={props.shops}
        empty="No ingredients yet. Add what this meal needs below." onAdd={props.onAdd} onUpdate={props.onUpdate} onDelete={props.onDelete}>
        {props.people}
      </IngredientsEditor>
      
      {props.children}
    </section>
  )
}
