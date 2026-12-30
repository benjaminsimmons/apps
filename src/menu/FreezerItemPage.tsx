import { useState, type JSX } from 'react'
import type { FetchLike } from '../shared/driveStore.ts'
import { askGemini } from '../shared/gemini.ts'
import { ShareNote } from '../shared/ShareContext.tsx'
import type { FreezerActions } from './freezerActions.ts'
import { freezingLine } from './freezerAi.ts'
import { FreezerForm } from './FreezerForm.tsx'
import { FreezerStock } from './FreezerStock.tsx'
import { IngredientsEditor } from './IngredientsEditor.tsx'
import { MealRecipe } from './MealRecipe.tsx'
import { clashes, currentPrefs } from './prefs.ts'
import { RECIPE_NOTHING, missingIngredients, parseRecipeReply, recipePrompt, type RecipeReply } from './recipe.ts'
import { shopNames } from './shops.ts'
import type { DateString, FreezerItem, MenuData } from './types.ts'

export interface FreezerItemPageProps {
  data: MenuData
  item: FreezerItem
  today: DateString
  actions: FreezerActions
  geminiKey: string
  fetchFn: FetchLike
  onDeleted: () => void
}

/** One snack or dessert: what is in the freezer, its recipe, its ingredients and its options. */
export function FreezerItemPage({ data, item, today, actions, geminiKey, fetchFn, onDeleted }: FreezerItemPageProps): JSX.Element {
  const [saved, setSaved] = useState(false)
  const prefs = currentPrefs(data)
  const clash = clashes(item, prefs)
  const write = geminiKey === '' ? null : async (): Promise<RecipeReply> => {
    const found = parseRecipeReply(await askGemini(fetchFn, geminiKey, recipePrompt(item, prefs, [freezingLine(item)])))
    if (found === null) throw new Error(RECIPE_NOTHING)
    return { method: found.method, ingredients: missingIngredients(item, found.ingredients) }
  }
  return (
    <section className="meal" aria-labelledby="view-title">
      <h1 id="view-title">{item.name}</h1>
      <ShareNote of={item.id} />
      <p className="subtitle"><a href="#/menu/freezer">All freezer snacks</a></p>
      {clash.length > 0 && <p className="clash" role="note">{'Clashes with your food preferences: ' + clash.join(', ') + '.'}</p>}
      <FreezerStock key={item.makes} item={item} today={today} onTake={() => { actions.takeOne(item.id) }} onPlan={() => { actions.planBatch(item.id) }} onCancel={() => { actions.cancelBatch(item.id) }}
        onMade={(portions, made) => actions.madeBatch(item.id, portions, made)} onCount={(made, left) => { actions.countBatch(item.id, made, left) }} />
      <MealRecipe recipe={item.recipe} onSave={(text) => actions.setRecipe(item.id, text)} write={write}
        onAddIngredients={(items) => { for (const input of items) actions.addIngredient(item.id, input) }} />
      <IngredientsEditor ingredients={item.ingredients} shops={shopNames(data)} askDate={false} empty="No ingredients yet. Add what one batch needs below."
        onAdd={(input) => actions.addIngredient(item.id, input)} onUpdate={(id, input) => actions.updateIngredient(item.id, id, input)} onDelete={(id) => { actions.deleteIngredient(item.id, id) }} />
      <details className="list-tools freezer-tools" onToggle={() => setSaved(false)}>
        <summary>Name, portions and delete</summary>
        <FreezerForm key={[item.name, item.kind, item.makes, item.low, item.months].join('|')} idPrefix="edit-freezer" start={item} submitLabel="Save" onSave={(input) => { const ok = actions.update(item.id, input); setSaved(ok); return ok }} />
        {saved && <p role="status">Saved.</p>}
        <button type="button" className="danger" onClick={() => { if (window.confirm('Delete ' + item.name + ', with its recipe and what is in the freezer?') && actions.remove(item.id)) onDeleted() }}>{'Delete ' + item.name}</button>
      </details>
    </section>
  )
}
