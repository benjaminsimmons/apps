import { useState } from 'react'
import type { JSX } from 'react'

export interface MealRecipeProps {
  /** The meal's recipe, or undefined when it has none. */
  recipe: string | undefined
  /** True when the recipe was saved. */
  onSave: (recipe: string) => boolean
  /** Asks Gemini to write the recipe and gives its text; null or not given when there is no Gemini key. */
  write?: (() => Promise<string>) | null
}

export function MealRecipe(props: MealRecipeProps): JSX.Element {
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  
  const start = () => { 
    setText(props.recipe ?? '') 
    setError('')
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
  
  const ask = async (write: () => Promise<string>) => {
    setError('')
    setBusy(true)
    try {
      setText(await write())
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
    setBusy(false)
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
        {props.write != null && (
          <button type="button" className="secondary" disabled={busy} onClick={() => { const w = props.write; if (w != null) void ask(w) }}>
            {busy ? 'Writing…' : 'Write with Gemini'}
          </button>
        )}
        {error !== '' && <p role="alert">{error}</p>}
        <button type="submit">Save recipe</button>
        <button type="button" onClick={handleCancel}>Cancel</button>
      </form>
    </section>
  )
}
