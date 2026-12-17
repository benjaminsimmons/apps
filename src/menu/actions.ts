import type { MenuData } from './types.ts'
import {
  addMeal as addMealData, renameMeal as renameMealData, deleteMeal as deleteMealData, setRecipe as setRecipeData,
  addIngredient as addIngredientData, updateIngredient as updateIngredientData, deleteIngredient as deleteIngredientData,
  type IngredientInput,
} from './meals.ts'
import {
  startWeek as startWeekData, togglePick as togglePickData, moveMeal as moveMealData,
  recordDates as recordDatesData, sortWeek as sortWeekData, type DateEntry,
} from './week.ts'
import { mergeData, parseJson } from './transfer.ts'
import { setPrefs as setPrefsData, type PrefsInput } from './prefs.ts'
import {
  addExtra as addExtraData, updateExtra as updateExtraData, deleteExtra as deleteExtraData,
  addExtraToWeek as addExtraToWeekData, removeExtraFromWeek as removeExtraFromWeekData, toggleHave as toggleHaveData,
  type ExtraInput,
} from './extras.ts'
import { applyBulk as applyBulkData, undoBulk as undoBulkData, type MenuBulkAction, type MenuBulkUndo } from './bulk.ts'
import { addSuggestedMeal as addSuggestedMealData, type SuggestedMeal } from './suggest.ts'
import type { Change } from './useMenu.ts'

export interface MenuActions {
  /** Gives the new meal's id, or null when a check failed. */
  addMeal(name: string): string | null
  renameMeal(id: string, name: string): boolean
  setRecipe(id: string, recipe: string): boolean
  deleteMeal(id: string): boolean
  addIngredient(mealId: string, input: IngredientInput): boolean
  updateIngredient(mealId: string, ingredientId: string, input: IngredientInput): boolean
  deleteIngredient(mealId: string, ingredientId: string): boolean
  /** Adds a meal Gemini suggested, with its ingredients, as one change. */
  addSuggestedMeal(meal: SuggestedMeal): boolean
  startWeek(start: string): boolean
  togglePick(mealId: string): boolean
  moveMeal(mealId: string, step: -1 | 1): boolean
  recordDates(entries: DateEntry[]): boolean
  sortWeek(): boolean
  /** Saves the household's food preferences. */
  setPrefs(input: PrefsInput): boolean
  addExtra(input: ExtraInput): boolean
  updateExtra(id: string, input: ExtraInput): boolean
  deleteExtra(id: string): boolean
  /** Puts an item on this week's shopping list, saving it as an extra item first when it is new. */
  addExtraToWeek(input: ExtraInput): boolean
  removeExtraFromWeek(extraId: string): boolean
  toggleHave(key: string): boolean
  /** Makes the ticked bulk changes as one change; gives what Undo needs, or null when it failed. */
  applyBulk(list: MenuBulkAction[]): MenuBulkUndo | null
  undoBulk(undo: MenuBulkUndo): boolean
  /** Merges a backup file in. Gives the number of live meals in the backup, or null when it is not a backup. */
  restore(text: string): number | null
}

export function menuActions(run: (change: Change, replaceUnreadable?: boolean) => boolean, makeId: () => string): MenuActions {
  return {
    addMeal(name) {
      const id = makeId()
      const ok = run((d, now) => addMealData(d, name, now, id))
      return ok ? id : null
    },
    
    renameMeal(id, name) {
      return run((d, now) => renameMealData(d, id, name, now))
    },
    
    setRecipe(id, recipe) {
      return run((d, now) => setRecipeData(d, id, recipe, now))
    },
    
    deleteMeal(id) {
      return run((d, now) => deleteMealData(d, id, now))
    },
    
    addIngredient(mealId, input) {
      const id = makeId()
      return run((d, now) => addIngredientData(d, mealId, input, now, id))
    },
    
    updateIngredient(mealId, ingredientId, input) {
      return run((d, now) => updateIngredientData(d, mealId, ingredientId, input, now))
    },
    
    deleteIngredient(mealId, ingredientId) {
      return run((d, now) => deleteIngredientData(d, mealId, ingredientId, now))
    },
    
    addSuggestedMeal(meal) {
      const mealId = makeId()
      const ingredientIds: string[] = []
      for (let i = 0; i < meal.ingredients.length; i++) {
        ingredientIds.push(makeId())
      }
      return run((d, now) => addSuggestedMealData(d, meal, now, mealId, ingredientIds))
    },
    
    startWeek(start) {
      return run((d, now) => startWeekData(d, start, now))
    },
    
    togglePick(mealId) {
      return run((d, now) => togglePickData(d, mealId, now))
    },
    
    moveMeal(mealId, step) {
      return run((d, now) => moveMealData(d, mealId, step, now))
    },
    
    recordDates(entries) {
      return run((d, now) => recordDatesData(d, entries, now))
    },
    
    sortWeek() {
      return run((d, now) => sortWeekData(d, now))
    },
    
    setPrefs(input) {
      return run((d, now) => setPrefsData(d, input, now))
    },
    
    addExtra(input) {
      const id = makeId()
      return run((d, now) => addExtraData(d, input, now, id))
    },
    
    updateExtra(id, input) {
      return run((d, now) => updateExtraData(d, id, input, now))
    },
    
    deleteExtra(id) {
      return run((d, now) => deleteExtraData(d, id, now))
    },
    
    addExtraToWeek(input) {
      const id = makeId()
      return run((d, now) => addExtraToWeekData(d, input, now, id))
    },
    
    removeExtraFromWeek(extraId) {
      return run((d, now) => removeExtraFromWeekData(d, extraId, now))
    },
    
    toggleHave(key) {
      return run((d, now) => toggleHaveData(d, key, now))
    },
    
    applyBulk(list) {
      let undo: MenuBulkUndo | null = null
      const ok = run((d, now) => {
        const after = applyBulkData(d, list, makeId, now)
        undo = { before: d, after }
        return after
      })
      return ok ? undo : null
    },
    
    undoBulk(undo) {
      return run((d, now) => undoBulkData(undo, d, now))
    },
    
    restore(text) {
      let count = 0
      const ok = run((d, now) => {
        const backup = parseJson(text)
        count = backup.meals.filter((m) => m.deleted !== true).length
        // The backup wins: every record in it is stamped with now and merged first, so it beats anything changed
        // or deleted here since the backup was taken (mergeData keeps the first list's record on a tie).
        const at = now.toISOString()
        const stamped: MenuData = {
          version: 1,
          meals: backup.meals.map((r) => ({ ...r, updatedAt: at })),
          weeks: backup.weeks.map((r) => ({ ...r, updatedAt: at })),
        }
        return mergeData(stamped, d)
      }, true)   // true: a restore may replace a menu file that could not be read
      return ok ? count : null
    },
  }
}
