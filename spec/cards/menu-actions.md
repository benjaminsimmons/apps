# menu actions.ts

**File:** `src/menu/actions.ts`
**Tests:** `tests/menu-actions.test.ts`
**Depends on:** `src/menu/types.ts`, `src/menu/meals.ts`, `src/menu/manyMeals.ts`, `src/menu/week.ts`, `src/menu/variety.ts`, `src/menu/shops.ts`, `src/menu/receipt.ts`, `src/menu/transfer.ts`, `src/menu/prefs.ts`, `src/menu/extras.ts`, `src/menu/bulk.ts`, `src/menu/suggest.ts`, `src/menu/useMenu.ts`, `src/shared/records.ts`, `src/shared/savedPages.ts`, `src/shared/answerUndo.ts`

## Purpose
The Menu planner's actions, each one a call to `run` with a change from the data modules, so the page never
changes data itself.

## Interface
```ts
import type { IngredientInput } from './meals.ts'
import type { PrefsInput } from './prefs.ts'
import type { ExtraInput } from './extras.ts'
import type { MenuBulkAction, MenuBulkUndo } from './bulk.ts'
import type { SuggestedMeal } from './suggest.ts'
import type { ReceiptRow } from './receipt.ts'
import type { Change } from './useMenu.ts'
import type { DateEntry } from './week.ts'
import type { MenuData } from './types.ts'

/** What Undo needs after Gemini's changes were applied: the data just before and just after. */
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
  deleteMeal(id: string): boolean
  /** Deletes the ticked meals as one change, taking them out of this week. */
  deleteMeals(ids: string[]): boolean
  /** Makes the ticked meals active (true) or inactive (false) as one change; making them inactive takes them out of this week. */
  setActive(ids: string[], active: boolean): boolean
  addIngredient(mealId: string, input: IngredientInput): boolean
  updateIngredient(mealId: string, ingredientId: string, input: IngredientInput): boolean
  deleteIngredient(mealId: string, ingredientId: string): boolean
  /** Adds a meal Gemini suggested, with its ingredients, as one change. */
  addSuggestedMeal(meal: SuggestedMeal): boolean
  startWeek(start: string): boolean
  togglePick(mealId: string): boolean
  /** Fills the week's empty places with a varied choice of meals, keeping the ones already picked. */
  fillWeek(): boolean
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
  /** Changes to the list of shops, by name. Renaming also renames the shop in every ingredient and extra item. */
  addShop(name: string): boolean
  renameShop(from: string, to: string): boolean
  moveShop(name: string, step: -1 | 1): boolean
  deleteShop(name: string): boolean
  /** Saves the lines checked on a receipt as one change; gives how many shopping list items were ticked off and extra items added, or null when it failed. */
  saveReceipt(rows: ReceiptRow[], shop: string): { ticked: number; added: number } | null
  /** Makes the ticked bulk changes as one change; gives what Undo needs, or null when it failed. */
  applyBulk(list: MenuBulkAction[]): MenuBulkUndo | null
  undoBulk(undo: MenuBulkUndo): boolean
  /** Merges a backup file in. Gives the number of live meals in the backup, or null when it is not a backup. */
  restore(text: string): number | null
  /** Applies a file Gemini wrote, as `restore` does, with its food preferences and extra items too. Gives how many records changed and what Undo needs, or null when it is not a Menu planner file. */
  applyAnswer(text: string): { count: number; undo: MenuAnswerUndo } | null
  /** Puts back what the applied file changed and deletes what it added. */
  undoAnswer(undo: MenuAnswerUndo): boolean
  /** Keeps a web page Gemini built, under a name. */
  savePage(name: string, html: string): boolean
  renamePage(id: string, name: string): boolean
  deletePage(id: string): boolean
}

export function menuActions(run: (change: Change, replaceUnreadable?: boolean) => boolean, makeId: () => string): MenuActions
```

## Rules
- **imports**: the file's imports are exactly these lines and no others; the data functions are imported under new names ending `Data`, so they never clash with the action names:
  ```ts
  import { MenuError, type MenuData } from './types.ts'
  import {
    addMeal as addMealData, renameMeal as renameMealData, deleteMeal as deleteMealData, setRecipe as setRecipeData, setFavourite as setFavouriteData,
    addIngredient as addIngredientData, updateIngredient as updateIngredientData, deleteIngredient as deleteIngredientData,
    type IngredientInput,
  } from './meals.ts'
  import { deleteMeals as deleteMealsData, setActive as setActiveData } from './manyMeals.ts'
  import {
    startWeek as startWeekData, togglePick as togglePickData, moveMeal as moveMealData,
    recordDates as recordDatesData, sortWeek as sortWeekData, type DateEntry,
  } from './week.ts'
  import { fillWeek as fillWeekData } from './variety.ts'
  import {
    addShop as addShopData, renameShop as renameShopData, moveShop as moveShopData, deleteShop as deleteShopData, noteShop,
  } from './shops.ts'
  import { saveReceipt as saveReceiptData, type ReceiptRow } from './receipt.ts'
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
  import type { Rec } from '../shared/records.ts'
  import { addPage as addPageData, renamePage as renamePageData, deletePage as deletePageData, type SavedPage } from '../shared/savedPages.ts'
  import { changedCount, putBack } from '../shared/answerUndo.ts'
  ```
- **add-meal**: `addMeal(name)` makes one id with `makeId()` before calling `run`, runs `(d, now) => addMealData(d, name, now, id)`, and gives the id when `run` returns true, otherwise null.
- **add-ingredient**: `addIngredient(mealId, input)` makes its id with `makeId()` and runs `(d, now) => addIngredientData(d, mealId, input, now, id)`, returning what `run` returns.
- **add-suggested**: `addSuggestedMeal(meal)` makes the meal's id with `makeId()`, then one id per ingredient with `makeId()`, in order, all before calling `run`; it runs `(d, now) => addSuggestedMealData(d, meal, now, mealId, ingredientIds)` and returns what `run` returns.
- **extras**: `addExtra(input)` and `addExtraToWeek(input)` each make one id with `makeId()` before calling `run`, and run `(d, now) => addExtraData(d, input, now, id)` and `(d, now) => addExtraToWeekData(d, input, now, id)`, returning what `run` returns.
- **bulk**: `applyBulk` and `undoBulk` are written exactly as in the Shape: `applyBulk` passes `makeId` to `applyBulkData`, and gives `{ before, after }` when `run` returns true, otherwise null.
- **the-rest**: `renameMeal`, `setRecipe`, `deleteMeal`, `updateIngredient`, `deleteIngredient`, `startWeek`, `togglePick`, `moveMeal`, `recordDates`, `sortWeek`, `setPrefs`, `updateExtra`, `deleteExtra`, `removeExtraFromWeek` and `toggleHave` each return what `run` returns, running the data function of the same name (imported as `…Data`) with the same arguments and `now`.
- **many-meals**: `deleteMeals(ids)` runs `(d, now) => deleteMealsData(d, ids, now)` and `setActive(ids, active)` runs `(d, now) => setActiveData(d, ids, active, now)` from `./manyMeals.ts`, each returning what `run` returns, so every ticked meal changes in one change and a mistake shows its message ("Menu planner: bulk delete and deactivate meals").
- **restore**: `restore` is written exactly as in the Shape. `parseJson` throws a `MenuError`, so a bad file shows its message and gives null. It gives the number of meals in the backup that are not deleted when `run` returns true, otherwise null.
- **restore-wins**: the backup's records, stamped with `now`, are merged first with `mergeData(stamped, d)`, so every meal in the backup comes back as it was, even one deleted or changed here after the backup was taken.
- **restore-prefs-extras**: the backup's `prefs`, `likes`, `extras` and `shops`, when it has them, are stamped and merged first the same way, so they come back too; a backup without one leaves what is here as it is ("Menu planner: Restore loads the food preferences and extra items in the file").
- **set-favourite**: `setFavourite(id, on)` runs `setFavourite` from `./meals.ts` ("Menu planner: favourite meals").
- **apply-answer**: `applyAnswer` and `undoAnswer` are written exactly as in the Shape. Like `restore`, Gemini's file wins: its meals and weeks, and its `prefs`, `likes`, `extras` and `shops` when it has them, are stamped with `now` and merged first. `count` is the sum of `changedCount(before, after)` over meals, weeks, prefs, likes, extras and shops. `undoAnswer` runs `putBack` on each of those lists, so what changed goes back and what was added is deleted; prefs, likes, extras and shops only when the applied data had them. Saved pages are never touched.
- **pages**: `savePage`, `renamePage` and `deletePage` are written exactly as in the Shape: each sets `pages` to the result of the data function from `../shared/savedPages.ts`, run inside `pagesChange`, which rethrows its error as a `MenuError` so `run` shows the message and gives false. `savePage` makes the page's id with `makeId()` before calling `run`.
- **restore-replaces**: `restore` runs with `run(change, true)`, so it can replace a menu file that could not be read; every other action calls `run` with the change alone.
- **fill-week**: `fillWeek()` runs `fillWeek` from `./variety.ts` (imported as `fillWeekData`) ("Menu planner: pick a varied week from the meal list").
- **shops**: `addShop(name)`, `renameShop(from, to)`, `moveShop(name, step)` and `deleteShop(name)` run the functions of the same name from `./shops.ts` (imported as `…Data`) with `now` and `makeId`. `addIngredient`, `updateIngredient`, `addExtra`, `updateExtra` and `addExtraToWeek` run their change through `withShop`, which runs `noteShop` with the input's shop in the same change, so a shop typed there joins the list ("Menu planner: shop drop-down that suggests as you type, with an editable shop list").
- **save-receipt**: `saveReceipt(rows, shop)` runs `saveReceipt` from `./receipt.ts` (imported as `saveReceiptData`) with `now` and `makeId` as one change, and gives `{ ticked, added }`, or null when it failed ("Menu planner: scan a supermarket receipt to load ingredients").

## Shape
Inside `menuActions`, before the returned object:
```ts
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
```
The new members, after `deleteMeal`:
```ts
deleteMeals(ids) {
  return run((d, now) => deleteMealsData(d, ids, now))
},

setActive(ids, active) {
  return run((d, now) => setActiveData(d, ids, active, now))
},
```
and
```ts
saveReceipt(rows, shop) {
  let counts = { ticked: 0, added: 0 }
  const ok = run((d, now) => {
    const saved = saveReceiptData(d, rows, shop, now, makeId)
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
    // The food preferences, the Preferences text and the extra items come back too, when the backup has them.
    if (backup.prefs !== undefined) stamped.prefs = stampAll(backup.prefs, at)
    if (backup.likes !== undefined) stamped.likes = stampAll(backup.likes, at)
    if (backup.extras !== undefined) stamped.extras = stampAll(backup.extras, at)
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
    const stamped: MenuData = { version: 1, meals: stampAll(file.meals, at), weeks: stampAll(file.weeks, at) }
    if (file.prefs !== undefined) stamped.prefs = stampAll(file.prefs, at)
    if (file.likes !== undefined) stamped.likes = stampAll(file.likes, at)
    if (file.extras !== undefined) stamped.extras = stampAll(file.extras, at)
    if (file.shops !== undefined) stamped.shops = stampAll(file.shops, at)
    const after = mergeData(stamped, d)
    const count = changedCount(d.meals, after.meals) + changedCount(d.weeks, after.weeks)
      + changedCount(d.prefs ?? [], after.prefs ?? []) + changedCount(d.likes ?? [], after.likes ?? []) + changedCount(d.extras ?? [], after.extras ?? [])
      + changedCount(d.shops ?? [], after.shops ?? [])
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
    if (after.extras !== undefined) back.extras = putBack(before.extras ?? [], after.extras, d.extras ?? [], at)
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
```
Never wrap `run` in `try`: the change throws, and `run` catches it and shows the message. Only `pagesChange` catches, to rethrow as a `MenuError`.

## Out of scope
Showing messages (the hook does that), the Apply and Undo buttons and the saved pages list (`../shared/AskAiPanel.tsx`), the tick boxes (`MealSelect.tsx`).

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
} from './meals.ts'
import {
=======
} from './meals.ts'
import { deleteMeals as deleteMealsData, setActive as setActiveData } from './manyMeals.ts'
import {
>>>>>>> REPLACE
<<<<<<< SEARCH
  deleteMeal(id: string): boolean
  addIngredient(mealId: string, input: IngredientInput): boolean
=======
  deleteMeal(id: string): boolean
  /** Deletes the ticked meals as one change, taking them out of this week. */
  deleteMeals(ids: string[]): boolean
  /** Makes the ticked meals active (true) or inactive (false) as one change; making them inactive takes them out of this week. */
  setActive(ids: string[], active: boolean): boolean
  addIngredient(mealId: string, input: IngredientInput): boolean
>>>>>>> REPLACE
<<<<<<< SEARCH
      return run((d, now) => deleteMealData(d, id, now))
    },
=======
      return run((d, now) => deleteMealData(d, id, now))
    },

    deleteMeals(ids) {
      return run((d, now) => deleteMealsData(d, ids, now))
    },

    setActive(ids, active) {
      return run((d, now) => setActiveData(d, ids, active, now))
    },
>>>>>>> REPLACE
```
