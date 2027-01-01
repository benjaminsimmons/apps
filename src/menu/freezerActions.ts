import {
  addFreezer, addFreezerIngredient, countBatch, deleteFreezer, deleteFreezerIngredient, madeBatch, putBack, setFreezerRecipe, takeOne, updateFreezer,
  updateFreezerIngredient, type FreezerInput,
} from './freezer.ts'
import { addFreezerIdea, type FreezerIdea } from './freezerAi.ts'
import type { IngredientInput } from './ingredients.ts'
import { cancelBatch, planBatch } from './planBatch.ts'
import { noteShop } from './shops.ts'
import type { DateString } from './types.ts'
import type { Change } from './useMenu.ts'

/** Every change to the freezer snacks. Each gives true when it worked. */
export interface FreezerActions {
  /** Gives the new one's id, or null when a check failed. */
  add(input: FreezerInput): string | null
  addIdea(idea: FreezerIdea): boolean
  update(id: string, input: FreezerInput): boolean
  remove(id: string): boolean
  setRecipe(id: string, recipe: string): boolean
  addIngredient(id: string, input: IngredientInput): boolean
  updateIngredient(id: string, ingredientId: string, input: IngredientInput): boolean
  deleteIngredient(id: string, ingredientId: string): boolean
  planBatch(id: string): boolean
  cancelBatch(id: string): boolean
  madeBatch(id: string, portions: number, made: DateString): boolean
  countBatch(id: string, made: DateString, left: number): boolean
  takeOne(id: string): boolean
  putBack(id: string, made: DateString): boolean
}

export function freezerActions(run: (change: Change) => boolean, makeId: () => string): FreezerActions {
  /** A shop typed on an ingredient joins the shop list. */
  const withShop = (shop: string, change: Change): boolean => run((d, now) => noteShop(change(d, now), shop, now, makeId))
  return {
    add(input) {
      const id = makeId()
      return run((d, now) => addFreezer(d, input, now, id)) ? id : null
    },
    addIdea(idea) {
      const id = makeId()
      const ids = idea.ingredients.map(() => makeId())
      return run((d, now) => addFreezerIdea(d, idea, now, id, ids))
    },
    update: (id, input) => run((d, now) => updateFreezer(d, id, input, now)),
    remove: (id) => run((d, now) => deleteFreezer(d, id, now)),
    setRecipe: (id, recipe) => run((d, now) => setFreezerRecipe(d, id, recipe, now)),
    addIngredient(id, input) {
      const ingredientId = makeId()
      return withShop(input.shop, (d, now) => addFreezerIngredient(d, id, input, now, ingredientId))
    },
    updateIngredient: (id, ingredientId, input) => withShop(input.shop, (d, now) => updateFreezerIngredient(d, id, ingredientId, input, now)),
    deleteIngredient: (id, ingredientId) => run((d, now) => deleteFreezerIngredient(d, id, ingredientId, now)),
    planBatch: (id) => run((d, now) => planBatch(d, id, now)),
    cancelBatch: (id) => run((d, now) => cancelBatch(d, id, now)),
    madeBatch: (id, portions, made) => run((d, now) => madeBatch(d, id, portions, made, now)),
    countBatch: (id, made, left) => run((d, now) => countBatch(d, id, made, left, now)),
    takeOne: (id) => run((d, now) => takeOne(d, id, now)),
    putBack: (id, made) => run((d, now) => putBack(d, id, made, now)),
  }
}
