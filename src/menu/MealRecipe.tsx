import { useState } from 'react'
import type { JSX } from 'react'

export interface MealRecipeProps {
  /** The meal's recipe, or undefined when it has none. */
  recipe: string | undefined
  /** True when the recipe was saved. */
  onSave: (recipe: string) => boolean
}

export function MealRecipe(props: MealRecipeProps): JSX.Element {
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState('')
  
  const start = () => { 
    setText(props.recipe ?? '') 
    setEditing(true) 
  }
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (props.onSave(text)) {
      setEditing(false)
    }
  }
  
  const handleCancel = () => {
    setEditing(false)
  }
  
  if (!editing) {
    return (
      <section className="recipe" aria-labelledby="recipe-title">
        <h2 id="recipe-title">Recipe</h2>
        {props.recipe ? (
          <>
            <div className="recipe-text" style={{ whiteSpace: 'pre-wrap' }}>
              {props.recipe}
            </div>
            <button type="button" onClick={start}>Change recipe</button>
          </>
        ) : (
          <>
            <p className="empty">No recipe yet.</p>
            <button type="button" onClick={start}>Add a recipe</button>
          </>
        )}
      </section>
    )
  }
  
  return (
    <section className="recipe" aria-labelledby="recipe-title">
      <h2 id="recipe-title">Recipe</h2>
      <form onSubmit={handleSubmit}>
        <label htmlFor="recipe-input">Recipe</label>
        <textarea 
          id="recipe-input" 
          rows={12} 
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button type="submit">Save recipe</button>
        <button type="button" onClick={handleCancel}>Cancel</button>
      </form>
    </section>
  )
}
