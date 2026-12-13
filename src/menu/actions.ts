import type { MenuData } from './types.ts'
import {
  addMeal as addMealData, renameMeal as renameMealData, deleteMeal as deleteMealData,
  addIngredient as addIngredientData, updateIngredient as updateIngredientData, deleteIngredient as deleteIngredientData,
  type IngredientInput,
} from './meals.ts'
import {
  startWeek as startWeekData, togglePick as togglePickData, moveMeal as moveMealData,
  recordDates as recordDatesData, sortWeek as sortWeekData, type DateEntry,
} from './week.ts'
import { mergeData, parseJson } from './transfer.ts'
import { addSuggestedMeal as addSuggestedMealData, type SuggestedMeal } from './suggest.ts'
import type { Change } from './useMenu.ts'

export interface MenuActions {
  /** Gives the new meal's id, or null when a check failed. */
  addMeal(name: string): string | null
  renameMeal(id: string, name: string): boolean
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
  /** Merges a backup file in. Gives the number of live meals in the backup, or null when it is not a backup. */
  restore(text: string): number | null
}

export function menuActions(run: (change: Change, replaceUnreadable?: boolean) => boolean, makeId: () => string): MenuActions {
  return {
    addMeal(name: string): string | null {
      const id = makeId()
      const ok = run((d, now) => addMealData(d, name, now, id))
      return ok ? id : null
    },

    renameMeal(id: string, name: string): boolean {
      return run((d, now) => renameMealData(d, id, name, now))
    },

    deleteMeal(id: string): boolean {
      return run((d, now) => deleteMealData(d, id, now))
    },

    addIngredient(mealId: string, input: IngredientInput): boolean {
      const id = makeId()
      return run((d, now) => addIngredientData(d, mealId, input, now, id))
    },

    updateIngredient(mealId: string, ingredientId: string, input: IngredientInput): boolean {
      return run((d, now) => updateIngredientData(d, mealId, ingredientId, input, now))
    },

    deleteIngredient(mealId: string, ingredientId: string): boolean {
      return run((d, now) => deleteIngredientData(d, mealId, ingredientId, now))
    },

    addSuggestedMeal(meal: SuggestedMeal): boolean {
      const mealId = makeId()
      const ingredientIds: string[] = []
      for (let i = 0; i < meal.ingredients.length; i++) {
        ingredientIds.push(makeId())
      }
      return run((d, now) => addSuggestedMealData(d, meal, now, mealId, ingredientIds))
    },

    startWeek(start: string): boolean {
      return run((d, now) => startWeekData(d, start, now))
    },

    togglePick(mealId: string): boolean {
      return run((d, now) => togglePickData(d, mealId, now))
    },

    moveMeal(mealId: string, step: -1 | 1): boolean {
      return run((d, now) => moveMealData(d, mealId, step, now))
    },

    recordDates(entries: DateEntry[]): boolean {
      return run((d, now) => recordDatesData(d, entries, now))
    },

    sortWeek(): boolean {
      return run((d, now) => sortWeekData(d, now))
    },

    restore(text: string): number | null {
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
