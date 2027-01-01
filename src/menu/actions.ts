import { MenuError, type MenuData, type Nutrition, type Season, type Slot } from './types.ts'
import { addMeal as addMealData, renameMeal as renameMealData, deleteMeal as deleteMealData, setRecipe as setRecipeData, setFavourite as setFavouriteData, addIngredient as addIngredientData, updateIngredient as updateIngredientData, deleteIngredient as deleteIngredientData } from './meals.ts'
import type { IngredientInput } from './ingredients.ts'
import { setPeople as setPeopleData, type People } from './people.ts'
import { setNutrition as setNutritionData } from './nutrition.ts'
import { deleteMeals as deleteMealsData, setActive as setActiveData } from './manyMeals.ts'
import {
  togglePick as togglePickData, moveMeal as moveMealData,
  addDay as addDayData, removeDay as removeDayData, recordDates as recordDatesData, sortWeek as sortWeekData, type DateEntry,
} from './week.ts'
import { copyForSeason as copyForSeasonData, setSeasons as setSeasonsData } from './season.ts'
import { setGoodFor as setGoodForData } from './slots.ts'
import { setPlan as setPlanData, type PlanChoice, type When } from './planSettings.ts'
import { toggleHave as toggleHaveData } from './tickOff.ts'
import type { ShopRange } from './shopDays.ts'
import { fillWeek as fillWeekData } from './variety.ts'
import {
  addShop as addShopData, renameShop as renameShopData, moveShop as moveShopData, deleteShop as deleteShopData, noteShop,
} from './shops.ts'
import { saveReceipt as saveReceiptData, type ReceiptRow } from './receipt.ts'
import { beginNext as beginNextData, setFirstDay as setFirstDayData } from './nextPlan.ts'
import { saysTheSame, withoutTimes } from './weekChanges.ts'
import { mergeData, parseJson, type Restored } from './transfer.ts'
import { setPrefs as setPrefsData, type PrefsInput } from './prefs.ts'
import {
  addExtra as addExtraData, updateExtra as updateExtraData, deleteExtra as deleteExtraData,
  addExtraToWeek as addExtraToWeekData, removeExtraFromWeek as removeExtraFromWeekData,
  type ExtraInput,
} from './extras.ts'
import { applyBulk as applyBulkData, undoBulk as undoBulkData, type MenuBulkAction, type MenuBulkUndo } from './bulk.ts'
import { addSuggestedMeal as addSuggestedMealData, type SuggestedMeal } from './suggest.ts'
import type { Change } from './useMenu.ts'
import { live, type Rec } from '../shared/records.ts'
import { addPage as addPageData, renamePage as renamePageData, deletePage as deletePageData, type SavedPage } from '../shared/savedPages.ts'
import { freezerActions, type FreezerActions } from './freezerActions.ts'
import { changedCount, putBack } from '../shared/answerUndo.ts'

export interface MenuAnswerUndo {
  before: MenuData
  after: MenuData
}

export interface MenuActions {
  /** Gives the new meal's id, or null when a check failed. */
  addMeal(name: string): string | null
  renameMeal(id: string, name: string): boolean
  setRecipe(id: string, recipe: string): boolean
  /** Marks the meal as a favourite (true) or not. */
  setFavourite(id: string, on: boolean): boolean
  /** Saves how many people the meal's amounts are for, and how many to cook it for. */
  setPeople(id: string, people: People): boolean
  /** Saves what one serving of the meal has in it; no numbers removes it. */
  setNutrition(id: string, nutrition: Nutrition): boolean
  deleteMeal(id: string): boolean
  /** Deletes the ticked meals as one change, taking them out of this week. */
  deleteMeals(ids: string[]): boolean
  /** Makes the ticked meals active (true) or inactive (false) as one change; making them inactive takes them out of this week. */
  setActive(ids: string[], active: boolean): boolean
  /** Marks the seasons a meal suits; none means all year. */
  setSeasons(id: string, seasons: Season[]): boolean
  /** Marks the meals of the day a meal suits. */
  setGoodFor(id: string, slots: Slot[]): boolean
  /** Saves how many days and meals to plan and how many days to shop for; `when` says whether this plan changes too. */
  setPlan(choice: PlanChoice, when: When): boolean
  /** Copies a meal as its version for one season. Gives the copy's id, or null when a check failed. */
  copyForSeason(id: string, season: Season): string | null
  addIngredient(mealId: string, input: IngredientInput): boolean
  updateIngredient(mealId: string, ingredientId: string, input: IngredientInput): boolean
  deleteIngredient(mealId: string, ingredientId: string): boolean
  /** Adds a meal Gemini suggested, with its ingredients, as one change. */
  addSuggestedMeal(meal: SuggestedMeal): boolean
  /** Starts the next week, keeping this one's extra items that are not ticked off when asked to. */
  beginNext(start: string, keepExtras: boolean): boolean
  setFirstDay(start: string): boolean
  /** The week's changes are to its dinners when no other meal of the day is given. */
  togglePick(mealId: string, slot?: Slot): boolean
  /** Has a picked meal on one more day (1) or one fewer (-1). */
  changeDays(mealId: string, step: -1 | 1, slot?: Slot): boolean
  /** Fills the week's empty places with a varied choice of meals, keeping the ones already picked; those in `near` come last. */
  fillWeek(slot?: Slot, near?: string[]): boolean
  /** `at` is which of its days, counted among that meal of the day's; the first when not given. */
  moveMeal(mealId: string, step: -1 | 1, slot?: Slot, at?: number): boolean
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
  toggleHave(key: string, bought?: boolean, range?: ShopRange): boolean
  /** Changes to the list of shops, by name. Renaming also renames the shop in every ingredient and extra item. */
  addShop(name: string): boolean
  renameShop(from: string, to: string): boolean
  moveShop(name: string, step: -1 | 1): boolean
  deleteShop(name: string): boolean
  /** Saves the lines checked on a receipt as one change; gives how many shopping list items were ticked off and extra items added, or null when it failed. */
  saveReceipt(rows: ReceiptRow[], shop: string, range?: ShopRange): { ticked: number; added: number } | null
  /** Makes the ticked bulk changes as one change; gives what Undo needs, or null when it failed. */
  applyBulk(list: MenuBulkAction[]): MenuBulkUndo | null
  undoBulk(undo: MenuBulkUndo): boolean
  /** Merges a backup file in. Gives how many live meals and freezer snacks are in it, or null when it is not a backup. */
  restore(text: string): Restored | null
  /** Applies a file Gemini wrote, as `restore` does, with its food preferences and extra items too. Gives how many records changed and what Undo needs, or null when it is not a Menu planner file. */
  applyAnswer(text: string): { count: number; undo: MenuAnswerUndo } | null
  /** Puts back what the applied file changed and deletes what it added. */
  undoAnswer(undo: MenuAnswerUndo): boolean
  /** Keeps a web page Gemini built, under a name. */
  savePage(name: string, html: string): boolean
  renamePage(id: string, name: string): boolean
  deletePage(id: string): boolean
  /** Snacks and desserts for the freezer. */
  freezer: FreezerActions
}

export function menuActions(run: (change: Change, replaceUnreadable?: boolean) => boolean, makeId: () => string): MenuActions {
  /** Runs a change to the saved pages, turning its error into one the app shows. */
  function pagesChange(change: () => SavedPage[]): SavedPage[] {
    try {
      return change()
    } catch (e) {
      throw new MenuError(e instanceof Error ? e.message : String(e))
    }
  }
  const stampAll = <T extends Rec>(list: T[], at: string): T[] => list.map((r) => ({ ...r, updatedAt: at }))
  /** Runs a change that saves `shop` on an ingredient or extra item, then puts the shop on the list when it is new there. */
  const withShop = (shop: string, change: Change): boolean => run((d, now) => noteShop(change(d, now), shop, now, makeId))

  return {
    freezer: freezerActions(run, makeId),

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

    setFavourite(id, on) {
      return run((d, now) => setFavouriteData(d, id, on, now))
    },
    
    setPeople(id, people) {
      return run((d, now) => setPeopleData(d, id, people, now))
    },
    
    setNutrition: (id, nutrition) => run((d, now) => setNutritionData(d, id, nutrition, now)),

    deleteMeal(id) {
      return run((d, now) => deleteMealData(d, id, now))
    },

    deleteMeals(ids) {
      return run((d, now) => deleteMealsData(d, ids, now))
    },

    setSeasons: (id, seasons) => run((d, now) => setSeasonsData(d, id, seasons, now)),
    setGoodFor: (id, slots) => run((d, now) => setGoodForData(d, id, slots, now)),
    setPlan: (choice, when) => run((d, now) => setPlanData(d, choice, when, now)),
    copyForSeason(id, season) {
      const copyId = makeId()
      return run((d, now) => copyForSeasonData(d, id, season, now, copyId, (d.meals.find((m) => m.id === id)?.ingredients ?? []).map(() => makeId()))) ? copyId : null
    },

    setActive(ids, active) {
      return run((d, now) => setActiveData(d, ids, active, now))
    },
    
    addIngredient(mealId, input) {
      const id = makeId()
      return withShop(input.shop, (d, now) => addIngredientData(d, mealId, input, now, id))
    },
    
    updateIngredient(mealId, ingredientId, input) {
      return withShop(input.shop, (d, now) => updateIngredientData(d, mealId, ingredientId, input, now))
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
    
    beginNext: (start, keepExtras) => run((d, now) => beginNextData(d, start, keepExtras, now)),

    setFirstDay: (start) => run((d, now) => setFirstDayData(d, start, now)),
    
    togglePick(mealId, slot) {
      return run((d, now) => togglePickData(d, mealId, now, slot))
    },

    changeDays: (mealId, step, slot) => run((d, now) => (step === 1 ? addDayData : removeDayData)(d, mealId, now, slot)),
    
    fillWeek(slot, near) {
      return run((d, now) => fillWeekData(d, now, slot, near))
    },
    
    moveMeal(mealId, step, slot, at) {
      return run((d, now) => moveMealData(d, mealId, step, now, slot, at))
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
      return withShop(input.shop, (d, now) => addExtraData(d, input, now, id))
    },
    
    updateExtra(id, input) {
      return withShop(input.shop, (d, now) => updateExtraData(d, id, input, now))
    },
    
    deleteExtra(id) {
      return run((d, now) => deleteExtraData(d, id, now))
    },
    
    addExtraToWeek(input) {
      const id = makeId()
      return withShop(input.shop, (d, now) => addExtraToWeekData(d, input, now, id))
    },
    
    removeExtraFromWeek(extraId) {
      return run((d, now) => removeExtraFromWeekData(d, extraId, now))
    },
    
    toggleHave(key, bought, range) {
      return run((d, now) => toggleHaveData(d, key, now, bought, range))
    },
    
    addShop(name) {
      return run((d, now) => addShopData(d, name, now, makeId))
    },

    renameShop(from, to) {
      return run((d, now) => renameShopData(d, from, to, now, makeId))
    },

    moveShop(name, step) {
      return run((d, now) => moveShopData(d, name, step, now, makeId))
    },

    deleteShop(name) {
      return run((d, now) => deleteShopData(d, name, now, makeId))
    },

    saveReceipt(rows, shop, range) {
      let counts = { ticked: 0, added: 0 }
      const ok = run((d, now) => {
        const saved = saveReceiptData(d, rows, shop, now, makeId, range)
        counts = { ticked: saved.ticked, added: saved.added }
        return saved.data
      })
      return ok ? counts : null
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
      const count: Restored = { meals: 0, snacks: 0 }
      const ok = run((d, now) => {
        const backup = parseJson(text)
        count.meals = live(backup.meals).length
        count.snacks = live(backup.freezer ?? []).length
        // The backup wins: every record in it is stamped with now and merged first, so it beats anything changed
        // or deleted here since the backup was taken (mergeData keeps the first list's record on a tie).
        const at = now.toISOString()
        const stamped: MenuData = {
          version: 1,
          meals: backup.meals.map((r) => ({ ...r, updatedAt: at })),
          weeks: stampAll(backup.weeks.map(withoutTimes), at),
        }
        // The food preferences, the Preferences text, the extra items and the freezer snacks come back too, when the backup has them.
        if (backup.prefs !== undefined) stamped.prefs = stampAll(backup.prefs, at)
        if (backup.likes !== undefined) stamped.likes = stampAll(backup.likes, at)
        if (backup.planned !== undefined) stamped.planned = stampAll(backup.planned, at)
        if (backup.savedWeeks !== undefined) stamped.savedWeeks = stampAll(backup.savedWeeks, at)
        if (backup.extras !== undefined) stamped.extras = stampAll(backup.extras, at)
        if (backup.freezer !== undefined) stamped.freezer = stampAll(backup.freezer, at)
        if (backup.shops !== undefined) stamped.shops = stampAll(backup.shops, at)
        return mergeData(stamped, d)
      }, true)   // true: a restore may replace a menu file that could not be read
      return ok ? count : null
    },
    
    applyAnswer(text) {
      let result: { count: number; undo: MenuAnswerUndo } | null = null
      const ok = run((d, now) => {
        const file = parseJson(text)
        const at = now.toISOString()
        const stamped: MenuData = { version: 1, meals: stampAll(file.meals, at), weeks: file.weeks.map((w) => d.weeks.find((own) => saysTheSame(own, w)) ?? { ...withoutTimes(w), updatedAt: at }) }
        if (file.prefs !== undefined) stamped.prefs = stampAll(file.prefs, at)
        if (file.likes !== undefined) stamped.likes = stampAll(file.likes, at)
        if (file.planned !== undefined) stamped.planned = stampAll(file.planned, at)
        if (file.savedWeeks !== undefined) stamped.savedWeeks = stampAll(file.savedWeeks, at)
        if (file.extras !== undefined) stamped.extras = stampAll(file.extras, at)
        if (file.freezer !== undefined) stamped.freezer = stampAll(file.freezer, at)
        if (file.shops !== undefined) stamped.shops = stampAll(file.shops, at)
        const after = mergeData(stamped, d)
        const count = changedCount(d.meals, after.meals) + changedCount(d.weeks, after.weeks)
          + changedCount(d.prefs ?? [], after.prefs ?? []) + changedCount(d.likes ?? [], after.likes ?? []) + changedCount(d.extras ?? [], after.extras ?? [])
          + changedCount(d.shops ?? [], after.shops ?? []) + changedCount(d.freezer ?? [], after.freezer ?? []) + changedCount(d.planned ?? [], after.planned ?? [])
          + changedCount(d.savedWeeks ?? [], after.savedWeeks ?? [])
        result = { count, undo: { before: d, after } }
        return after
      })
      return ok ? result : null
    },
    
    undoAnswer(undo) {
      return run((d, now) => {
        const at = now.toISOString()
        const { before, after } = undo
        const back: MenuData = { ...d, meals: putBack(before.meals, after.meals, d.meals, at), weeks: putBack(before.weeks, after.weeks, d.weeks, at) }
        if (after.prefs !== undefined) back.prefs = putBack(before.prefs ?? [], after.prefs, d.prefs ?? [], at)
        if (after.likes !== undefined) back.likes = putBack(before.likes ?? [], after.likes, d.likes ?? [], at)
        if (after.planned !== undefined) back.planned = putBack(before.planned ?? [], after.planned, d.planned ?? [], at)
        if (after.savedWeeks !== undefined) back.savedWeeks = putBack(before.savedWeeks ?? [], after.savedWeeks, d.savedWeeks ?? [], at)
        if (after.extras !== undefined) back.extras = putBack(before.extras ?? [], after.extras, d.extras ?? [], at)
        if (after.freezer !== undefined) back.freezer = putBack(before.freezer ?? [], after.freezer, d.freezer ?? [], at)
        if (after.shops !== undefined) back.shops = putBack(before.shops ?? [], after.shops, d.shops ?? [], at)
        return back
      })
    },
    
    savePage(name, html) {
      const id = makeId()
      return run((d, now) => ({ ...d, pages: pagesChange(() => addPageData(d.pages, name, html, now, id)) }))
    },
    
    renamePage(id, name) {
      return run((d, now) => ({ ...d, pages: pagesChange(() => renamePageData(d.pages, id, name, now)) }))
    },
    
    deletePage(id) {
      return run((d, now) => ({ ...d, pages: pagesChange(() => deletePageData(d.pages, id, now)) }))
    },
  }
}
