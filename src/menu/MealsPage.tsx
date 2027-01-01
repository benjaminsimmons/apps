import type { JSX } from 'react'
import type { FetchLike } from '../shared/driveStore.ts'
import { askGemini } from '../shared/gemini.ts'
import type { DateString, MenuData } from './types.ts'
import type { MenuActions } from './actions.ts'
import { clashes, currentPrefs } from './prefs.ts'
import { seasonOf } from './season.ts'
import { SUGGEST_NOTHING, parseSuggestReply, suggestPrompt, whyNotAdded, type SuggestedMeal } from './suggest.ts'
import { favouritesFirst, knownIngredient, liveMeals } from './views.ts'
import { RecipeImport } from './RecipeImport.tsx'
import { MealsView } from './MealsView.tsx'

export interface MealsPageProps {
  data: MenuData
  actions: MenuActions
  today: DateString
  geminiKey: string
  fetchFn: FetchLike
  /** Called with the new meal's id after one is added by hand. */
  onMade: (id: string) => void
}

/** Menu planner's list of meals, with Gemini's ideas for new ones and a way to bring in a recipe. */
export function MealsPage(props: MealsPageProps): JSX.Element {
  const { data, actions, geminiKey } = props
  const prefs = currentPrefs(data)
  const season = seasonOf(props.today)
  const suggest = geminiKey === '' ? null : async (text: string): Promise<SuggestedMeal[]> => {
    const answer = await askGemini(props.fetchFn, geminiKey, suggestPrompt(text, season, data))
    const found = parseSuggestReply(answer, data)
    if (found === null) throw new Error(SUGGEST_NOTHING)
    return found
  }
  return (
    <MealsView meals={favouritesFirst(liveMeals(data))} suggest={suggest} season={season} clashes={(meal) => clashes(meal, prefs)}
      onFavourite={(id, on) => { actions.setFavourite(id, on) }}
      onDeleteMeals={(ids) => actions.deleteMeals(ids)}
      onSetActive={(ids, active) => actions.setActive(ids, active)}
      onAdd={(name) => {
        const id = actions.addMeal(name)
        if (id !== null) props.onMade(id)
        return id !== null
      }}
      recipeImport={<RecipeImport known={(name) => knownIngredient(data, name)} problem={(meal) => whyNotAdded(data, meal)} onAdd={(meal) => actions.addSuggestedMeal(meal)} />}
      onAddSuggested={(meal) => {
        actions.addSuggestedMeal(meal)
        return true
      }} />
  )
}
