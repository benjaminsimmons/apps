import type { JSX } from 'react'
import type { FetchLike } from '../shared/driveStore.ts'
import { askGemini } from '../shared/gemini.ts'
import type { Meal, MenuData, Nutrition } from './types.ts'
import type { MenuActions } from './actions.ts'
import { NUTRITION_NOTHING, nutritionPrompt, parseNutritionReply } from './nutrition.ts'
import { clashes, currentPrefs } from './prefs.ts'
import { RECIPE_NOTHING, missingIngredients, parseRecipeReply, recipePrompt, type RecipeReply } from './recipe.ts'
import { versionsLeft } from './season.ts'
import { shopNames } from './shops.ts'
import { MealEditor } from './MealEditor.tsx'
import { MealNutrition } from './MealNutrition.tsx'
import { MealPeople } from './MealPeople.tsx'
import { MealRecipe } from './MealRecipe.tsx'
import { MealSeasons } from './MealSeasons.tsx'
import { MealSlots } from './MealSlots.tsx'
import { MealTools } from './MealTools.tsx'

export interface MealPageProps {
  data: MenuData
  /** The meal to show, or null when the address names one that is not there. */
  meal: Meal | null
  actions: MenuActions
  geminiKey: string
  fetchFn: FetchLike
  /** Called after the meal is deleted. */
  onDeleted: () => void
  /** Called with the copy's id after a version for another season is made. */
  onCopied: (id: string) => void
}

/** One meal: its recipe, its ingredients, its nutrition and its options. */
export function MealPage(props: MealPageProps): JSX.Element {
  const { data, meal, actions, geminiKey } = props
  if (meal === null) {
    return (
      <section aria-labelledby="view-title">
        <h1 id="view-title">Meal not found</h1>
        <p>This meal no longer exists.</p>
      </section>
    )
  }
  const prefs = currentPrefs(data)
  const write = geminiKey === '' ? null : async (): Promise<RecipeReply> => {
    const answer = await askGemini(props.fetchFn, geminiKey, recipePrompt(meal, prefs))
    const found = parseRecipeReply(answer)
    if (found === null) throw new Error(RECIPE_NOTHING)
    return { method: found.method, ingredients: missingIngredients(meal, found.ingredients) }
  }
  const estimate = geminiKey === '' ? null : async (): Promise<Nutrition> => {
    const found = parseNutritionReply(await askGemini(props.fetchFn, geminiKey, nutritionPrompt(meal)))
    if (found === null) throw new Error(NUTRITION_NOTHING)
    return found
  }
  return (
    <MealEditor key={meal.id} meal={meal} shops={shopNames(data)} clashes={clashes(meal, prefs)}
      onAdd={(input) => actions.addIngredient(meal.id, input)}
      onUpdate={(ingredientId, input) => actions.updateIngredient(meal.id, ingredientId, input)}
      onDelete={(ingredientId) => { actions.deleteIngredient(meal.id, ingredientId) }}
      people={<MealPeople serves={meal.serves} cookFor={meal.cookFor} onSave={(people) => actions.setPeople(meal.id, people)} />}
      top={<MealRecipe key={meal.id + '-recipe'} recipe={meal.recipe} onSave={(text) => actions.setRecipe(meal.id, text)} write={write}
        onAddIngredients={(items) => { for (const item of items) actions.addIngredient(meal.id, item) }} />}>
      <MealNutrition key={meal.id + '-nutrition'} nutrition={meal.nutrition} onSave={(nutrition) => actions.setNutrition(meal.id, nutrition)} estimate={estimate} />
      <MealSlots meal={meal} onSlots={(slots) => { actions.setGoodFor(meal.id, slots) }} />
      <MealSeasons meal={meal} versions={versionsLeft(data, meal)} onSeasons={(seasons) => { actions.setSeasons(meal.id, seasons) }}
        onCopy={(season) => { const id = actions.copyForSeason(meal.id, season); if (id !== null) props.onCopied(id) }} />
      <MealTools key={meal.id} meal={meal} onRename={(name) => actions.renameMeal(meal.id, name)}
        onDelete={() => {
          const ok = actions.deleteMeal(meal.id)
          if (ok) props.onDeleted()
          return ok
        }} />
    </MealEditor>
  )
}
