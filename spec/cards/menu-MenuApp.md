# menu MenuApp.tsx

**File:** `src/menu/MenuApp.tsx`
**Tests:** `tests/menu-MenuApp.test.tsx`
**Depends on:** `src/shared/AskAiPanel.tsx`, `src/shared/aiAnswer.ts`, `src/menu/aiContext.ts`, `src/shared/storage.ts`, `src/shared/router.ts`, `src/shared/ids.ts`, `src/shared/download.ts`, `src/shared/gemini.ts`, `src/shared/driveStore.ts`, `src/menu/types.ts`, `src/menu/week.ts`, `src/menu/shopping.ts`, `src/menu/views.ts`, `src/menu/transfer.ts`, `src/menu/speech.ts`, `src/menu/speechAi.ts`, `src/menu/phrase.ts`, `src/menu/useMenu.ts`, `src/menu/actions.ts`, `src/menu/MenuTopBar.tsx`, `src/menu/MenuNav.tsx`, `src/menu/WeekView.tsx`, `src/menu/PickView.tsx`, `src/menu/MealsView.tsx`, `src/menu/MealEditor.tsx`, `src/menu/MealTools.tsx`, `src/menu/MealRecipe.tsx`, `src/menu/ShoppingView.tsx`, `src/menu/DatesView.tsx`, `src/menu/MenuTransferView.tsx`, `src/menu/MenuSettingsView.tsx`, `src/menu/MenuGuideView.tsx`, `src/menu/MenuHowItWorksView.tsx`, `src/menu/suggest.ts`, `src/shared/drawer.ts`, `src/menu/prefs.ts`, `src/menu/recipe.ts`, `src/menu/FoodPrefs.tsx`, `src/menu/extras.ts`, `src/menu/bulk.ts`, `src/menu/ExtrasView.tsx`, `src/menu/BulkView.tsx`

## Purpose
The Menu planner's page: the top bar, the side menu, and the page the address names. It works like the Trip
planner's page, so the apps feel the same.

## Interface
```ts
import type { JSX } from 'react'
import type { FetchLike } from '../shared/driveStore.ts'
import type { Route } from '../shared/router.ts'
import type { TextStore } from '../shared/storage.ts'
import type { SharingApi } from '../shared/sharing.ts'
import type { Listener } from './speech.ts'

export interface MenuAppProps {
  store: TextStore
  route: Route
  canUseFolder: boolean
  onUseBrowser: () => void
  onUseFolder: () => void
  onUseDrive: (() => void) | null
  geminiKey: string
  onGeminiKey: (key: string) => void
  go: (hash: string) => void
  fetchFn: FetchLike
  /** For tests; the hook's own clock when not given. */
  clock?: () => Date
  /** For tests; `browserListener(window)` when not given. Null means the browser cannot listen. */
  listener?: Listener | null
  /** Sharing with other people through Google Drive; null or not given when the meals are not saved in Drive. */
  sharing?: SharingApi | null
}

export function MenuApp(props: MenuAppProps): JSX.Element
```

## Rules
- **layout**: a `<div>` whose className is `planner`, plus ` menu-open` while the menu is open, holding `MenuTopBar`, then `<div className="planner-body">` holding `MenuNav`, the backdrop (only while the menu is open), then `<main id="main" className="planner-main" tabIndex={-1} inert={drawer.open}>`, exactly as in the Shape.
- **menu**: the menu's state is `const drawer = useDrawer(route, 'menu-nav')` from `../shared/drawer.ts`, which starts closed, closes on every page change and handles Escape. The top bar's button calls `drawer.toggle`, a menu link (`onPick`) calls `drawer.close`, and the backdrop calls `drawer.dismiss`. While it is open, `main` has `inert={drawer.open}`, so Tab never reaches the page behind the menu. `main` also has `tabIndex={-1}`, so dismissing a notice can hand it the keyboard. No `menuOpen` state or Escape handler of its own.
- **loading**: until `api.loaded` is true, `main` shows only `<p role="status">` reading `Loading your meals…`.
- **pages**: `route.view` picks the page: `pick`, `meals`, `meal` (the live meal whose id is `route.id`), `shopping`, `extras`, `bulk`, `dates`, `transfer`, `settings`, `guide`, `how-it-works` or `accept`. Anything else, `''` included, is the week page.
- **week-page**: `<WeekView days={planDays(data)} hasDates={…} byHand={week?.byHand ?? false} onMove={(id, step) => { actions.moveMeal(id, step) }} onSort={() => { actions.sortWeek() }} />`, where `week` is `currentWeek(data)` and `hasDates` is true when the week has at least one key in `bestBefore`.
- **pick-page**: `<PickView meals={liveMeals(data)} picked={week?.mealIds ?? []} start={week?.start ?? null} today={today} onToggle={(id) => { actions.togglePick(id) }} onStartWeek={actions.startWeek} />`.
- **meals-page**: `<MealsView meals={liveMeals(data)} onAdd={…} suggest={suggestMeals} clashes={(m) => clashes(m, prefs)} onAddSuggested={actions.addSuggestedMeal} />`; adding calls `actions.addMeal(name)` and, when that gives an id, goes to `routeHash({ app: 'menu', view: 'meal', id })` and returns true; otherwise it returns false. Adding a suggested meal stays on the page.
- **suggest-meals**: `suggestMeals` is written exactly as in the Shape, with no `try`/`catch`: with no Gemini key it is null; otherwise it asks `askGemini(fetchFn, geminiKey, suggestPrompt(text, data))` and gives `parseSuggestReply(answer, data)`, rejecting with `new Error(SUGGEST_NOTHING)` when that is null.
- **meal-page**: for a live meal, `<MealEditor key={meal.id} meal={meal} shops={knownShops(data)} …>` with `onAdd` calling `actions.addIngredient(meal.id, input)`, `onUpdate` calling `actions.updateIngredient(meal.id, ingredientId, input)` and `onDelete` calling `actions.deleteIngredient(meal.id, ingredientId)`,
  `clashes={clashes(meal, prefs)}`, and `top` holding `<MealRecipe key={meal.id + '-recipe'} recipe={meal.recipe} onSave={(text) => actions.setRecipe(meal.id, text)} write={writeRecipe} onAddIngredients={(items) => { for (const item of items) actions.addIngredient(meal.id, item) }} />`, so the recipe shows above the ingredients ("Make recipes display at top of meal") and the ingredients Gemini listed that were ticked join the meal ("Menu planner: Write with Gemini puts the ingredients it lists into the meal's ingredients, not the recipe text").
  Its only child is `<MealTools key={meal.id} meal={meal} … />` whose rename calls `actions.renameMeal(meal.id, name)` and whose delete calls `actions.deleteMeal(meal.id)` and, when that returns true, goes to `'#/menu/meals'`.
- **prefs**: `prefs` is `currentPrefs(data)` from `./prefs.ts`, worked out once per render and used for the clash marks, the recipe prompt and the settings form.
- **write-recipe**: `writeRecipe` is written exactly as in the Shape, with no `try`/`catch`: null with no Gemini key or no meal; otherwise it asks `askGemini(fetchFn, geminiKey, recipePrompt(meal, prefs))` and reads it with `parseRecipeReply(answer)`, rejecting with `new Error(RECIPE_NOTHING)` when that is null; otherwise it gives the method and `missingIngredients(meal, found.ingredients)`, the ingredients the meal does not have yet.
- **missing-meal**: a `meal` page whose id is not a live meal shows `<h1 id="view-title">` reading `Meal not found` and a `<p>` reading `This meal no longer exists.`, inside `<section aria-labelledby="view-title">`.
- **shopping-page**: `<ShoppingView groups={shoppingList(data)} have={haveList(data)} extras={liveExtras(data)} shops={knownShops(data)} onHave={…} onAddExtra={actions.addExtraToWeek} onRemoveExtra={…} />`, where `onHave` calls `actions.toggleHave(key)` and `onRemoveExtra` calls `actions.removeExtraFromWeek(id)` ("Menu planner: edit the shopping list (remove what we have, add extra items)").
- **extras-page**: `<ExtrasView extras={liveExtras(data)} shops={knownShops(data)} onAdd={actions.addExtra} onUpdate={actions.updateExtra} onDelete={…} />`, where `onDelete` calls `actions.deleteExtra(id)`.
- **bulk-page**: `<BulkView data={data} hasGeminiKey={props.geminiKey !== ''} ask={…} onApply={…} onUndo={…} canUndo={bulkUndo !== null} />`, written exactly as in the Shape: `bulkUndo` is `useState<MenuBulkUndo | null>(null)`, `onApply` keeps what `actions.applyBulk` gives and returns false when it gives null, and `onUndo` calls `actions.undoBulk(bulkUndo)` and clears it.
- **dates-page**: `<DatesView items={weekItems(data)} listener={listener} readWithAi={readWithAi} today={today} onRecord={actions.recordDates} />`.
- **listener**: `listener` is made once, with `useState`, as `props.listener` when it is not `undefined`, otherwise `browserListener(window)`, exactly as in the Shape.
- **read-with-ai**: `readWithAi` is written exactly as in the Shape, with no `try`/`catch`: with no Gemini key (`''`) it is null; otherwise it asks `askGemini(fetchFn, geminiKey, datesPrompt(text, weekItems(data).map((i) => i.name), today))` and gives `parseDatesReply(answer)`, rejecting with `new Error(DATES_NOTHING)` when that is null. Errors from `askGemini` (such as `GEMINI_BAD_KEY`) pass through unchanged and the dates box shows them.
- **transfer-page**: `<MenuTransferView onExport={…} onRestore={actions.restore} message={api.message} />`, with `onExport` saving `exportJson(data)` as `'menu-backup-' + today + '.json'` (`application/json`) with `downloadText(document, …)`, where `today` is the one from `useMenu` (never `new Date()` or `toISOString` for the name). It never calls `go`.
- **ai-current**: this is a one-line change to the existing file. Make exactly one edit: on the one line that holds `aiPanel={<AskAiPanel appName="Menu planner"`, put `current={data} ` straight before `context={menuContext(data)}`. Keep every other line of the file exactly as it is, the header, menu and icons included. The `AskAiPanel` gets `current={data}`, written straight before `context=`, so it can list Gemini's changes for picking ("Apps: Ask an AI shows each of Gemini's changes so you pick which to apply"). Nothing else in the file changes.
- **ai-panel**: the transfer page passes `aiPanel={<AskAiPanel appName="Menu planner" schemaUrl={new URL('schemas/menu.schema.json', document.baseURI).href} task="change-data" current={data} context={menuContext(data)} askGemini={props.geminiKey === '' ? undefined : (prompt: string) => askGemini(props.fetchFn, props.geminiKey, prompt)} />}` to `MenuTransferView` (#321 (Apps: write and improve prompts for other AI, with the app's own context)). It also passes `isFile={canParse(parseJson)}` (`canParse` from `'../shared/aiAnswer.ts'`), `today={today}`, `pages={data.pages}`, `onSavePage={actions.savePage}`, `onRenamePage={actions.renamePage}` and `onDeletePage={actions.deletePage}`, and `onApply` and `onUndo` written exactly as in the Shape: `answerUndo` is `useState<MenuAnswerUndo | null>(null)`, `onApply` keeps the `undo` that `actions.applyAnswer` gives and returns its `count`, or null when it gives null, and `onUndo` calls `actions.undoAnswer(answerUndo)` and clears it ("Apps: the Ask an AI panel opens Gemini's answer in a new page, as a file or a checked web page, not as text on the page"). Import `AskAiPanel` from `'../shared/AskAiPanel.tsx'` and `menuContext` from `'./aiContext.ts'`.
- **settings-page**: `<MenuSettingsView storeLabel={store.label} … hasGeminiKey={geminiKey !== ''} />` with the store and key props passed through, then `<FoodPrefs prefs={prefs} onSave={actions.setPrefs} />`, then `<SharePanel appName="Menu planner" sharing={sharing} syncedAt={api.syncedAt} onSyncNow={api.syncNow} />` (#282 (Apps: share an app with another person through Google Drive, merged automatically)).
- **sharing**: `sharing` is `props.sharing ?? null`; the hook is `useMenu(store, props.clock, sharing === null ? undefined : sharing.others)`, so the other person's meals merge in only while sharing through Drive.
- **accept-page**: the page the invite link opens, `#/menu/accept?file=<id>&from=<address>`: `<AcceptShareView appName="Menu planner" sharing={sharing} fileId={route.params.file ?? ''} from={route.params.from ?? ''} … />`, whose `onAccepted` calls `api.syncNow()` and then goes to `'#/menu/settings'`.
- **messages**: when `api.message` is not empty and the page is not `transfer` (which shows it under the button pressed), `main` starts with `<p role="alert" className="message">` with it and a `type="button"` button `Dismiss` that calls `api.clearMessage()`. When `api.saveState` is `'failed'`, `<p role="alert" className="message">` reading `Your last change could not be saved. Check where your meals are saved in Settings.`
- **page-change**: an effect on the page and `route.id` calls `api.clearMessage()`, so a message never follows you to another page.
- **current**: the menu's `current` is the page's name, except that a meal's page is `'meals'`.

## Shape
The whole file, exactly:
```tsx
import { useEffect, useMemo, useState } from 'react'
import type { JSX } from 'react'
import type { FetchLike } from '../shared/driveStore.ts'
import { routeHash, type Route } from '../shared/router.ts'
import { useDrawer } from '../shared/drawer.ts'
import type { TextStore } from '../shared/storage.ts'
import { newId } from '../shared/ids.ts'
import { downloadText } from '../shared/download.ts'
import { askGemini } from '../shared/gemini.ts'
import { live } from '../shared/records.ts'
import type { SharingApi } from '../shared/sharing.ts'
import { AcceptShareView, SharePanel } from '../shared/SharePanel.tsx'
import type { SpokenDate } from './phrase.ts'
import { browserListener, type Listener } from './speech.ts'
import { DATES_NOTHING, datesPrompt, parseDatesReply } from './speechAi.ts'
import { SUGGEST_NOTHING, parseSuggestReply, suggestPrompt, type SuggestedMeal } from './suggest.ts'
import { currentWeek } from './week.ts'
import { haveList, shoppingList } from './shopping.ts'
import { knownShops, liveMeals, planDays, weekItems } from './views.ts'
import { exportJson, parseJson } from './transfer.ts'
import { useMenu } from './useMenu.ts'
import { menuActions, type MenuAnswerUndo } from './actions.ts'
import { MenuTopBar } from './MenuTopBar.tsx'
import { MenuNav } from './MenuNav.tsx'
import { WeekView } from './WeekView.tsx'
import { PickView } from './PickView.tsx'
import { MealsView } from './MealsView.tsx'
import { MealEditor } from './MealEditor.tsx'
import { MealTools } from './MealTools.tsx'
import { MealRecipe } from './MealRecipe.tsx'
import { ShoppingView } from './ShoppingView.tsx'
import { DatesView } from './DatesView.tsx'
import { MenuTransferView } from './MenuTransferView.tsx'
import { MenuSettingsView } from './MenuSettingsView.tsx'
import { MenuGuideView } from './MenuGuideView.tsx'
import { MenuHowItWorksView } from './MenuHowItWorksView.tsx'
import { AskAiPanel } from '../shared/AskAiPanel.tsx'
import { canParse } from '../shared/aiAnswer.ts'
import { menuContext } from './aiContext.ts'
import { clashes, currentPrefs } from './prefs.ts'
import { RECIPE_NOTHING, missingIngredients, parseRecipeReply, recipePrompt, type RecipeReply } from './recipe.ts'
import { FoodPrefs } from './FoodPrefs.tsx'
import { liveExtras } from './extras.ts'
import type { MenuBulkUndo } from './bulk.ts'
import { ExtrasView } from './ExtrasView.tsx'
import { BulkView } from './BulkView.tsx'

export interface MenuAppProps {
  store: TextStore
  route: Route
  canUseFolder: boolean
  onUseBrowser: () => void
  onUseFolder: () => void
  onUseDrive: (() => void) | null
  geminiKey: string
  onGeminiKey: (key: string) => void
  go: (hash: string) => void
  fetchFn: FetchLike
  /** For tests; the hook's own clock when not given. */
  clock?: () => Date
  /** For tests; `browserListener(window)` when not given. Null means the browser cannot listen. */
  listener?: Listener | null
  /** Sharing with other people through Google Drive; null or not given when the meals are not saved in Drive. */
  sharing?: SharingApi | null
}

export function MenuApp(props: MenuAppProps): JSX.Element {
  const { store, route, go } = props
  const sharing = props.sharing ?? null
  const api = useMenu(store, props.clock, sharing === null ? undefined : sharing.others)
  const { data, today } = api
  const actions = useMemo(() => menuActions(api.run, newId), [api.run])
  const drawer = useDrawer(route, 'menu-nav')
  const [bulkUndo, setBulkUndo] = useState<MenuBulkUndo | null>(null)
  const [answerUndo, setAnswerUndo] = useState<MenuAnswerUndo | null>(null)
  const [listener] = useState<Listener | null>(() => (props.listener !== undefined ? props.listener : browserListener(window)))
  const known = ['pick', 'meals', 'meal', 'shopping', 'extras', 'bulk', 'dates', 'transfer', 'settings', 'guide', 'how-it-works', 'accept']
  const page = known.includes(route.view) ? route.view : 'week'
  const week = currentWeek(data)
  const meal = page === 'meal' ? live(data.meals).find((m) => m.id === route.id) ?? null : null
  const clearMessage = api.clearMessage
  useEffect(() => { clearMessage() }, [page, route.id, clearMessage])
  const readWithAi = props.geminiKey === '' ? null : async (text: string): Promise<SpokenDate[]> => {
    const answer = await askGemini(props.fetchFn, props.geminiKey, datesPrompt(text, weekItems(data).map((i) => i.name), today))
    const found = parseDatesReply(answer)
    if (found === null) throw new Error(DATES_NOTHING)
    return found
  }
  const suggestMeals = props.geminiKey === '' ? null : async (text: string): Promise<SuggestedMeal[]> => {
    const answer = await askGemini(props.fetchFn, props.geminiKey, suggestPrompt(text, data))
    const found = parseSuggestReply(answer, data)
    if (found === null) throw new Error(SUGGEST_NOTHING)
    return found
  }
  const prefs = currentPrefs(data)
  const writeRecipe = props.geminiKey === '' || meal === null ? null : async (): Promise<RecipeReply> => {
    const answer = await askGemini(props.fetchFn, props.geminiKey, recipePrompt(meal, prefs))
    const found = parseRecipeReply(answer)
    if (found === null) throw new Error(RECIPE_NOTHING)
    return { method: found.method, ingredients: missingIngredients(meal, found.ingredients) }
  }

  // `content` starts as null, so it is always assigned; every page branch below sets it, one branch per page, as in the rules.
  let content: JSX.Element | null = null

  if (!api.loaded) {
    content = <p role="status">Loading your meals…</p>
  } else if (page === 'week') {
    content = (
      <WeekView 
        days={planDays(data)} 
        hasDates={Object.keys(week?.bestBefore ?? {}).length > 0} 
        byHand={week?.byHand ?? false} 
        onMove={(id, step) => { actions.moveMeal(id, step) }} 
        onSort={() => { actions.sortWeek() }} 
      />
    )
  } else if (page === 'pick') {
    content = (
      <PickView 
        meals={liveMeals(data)} 
        picked={week?.mealIds ?? []} 
        start={week?.start ?? null} 
        today={today} 
        onToggle={(id) => { actions.togglePick(id) }} 
        onStartWeek={actions.startWeek} 
      />
    )
  } else if (page === 'meals') {
    content = (
      <MealsView 
        meals={liveMeals(data)} 
        onAdd={(name) => {
          const id = actions.addMeal(name)
          if (id !== null) {
            go(routeHash({ app: 'menu', view: 'meal', id }))
            return true
          }
          return false
        }} 
        suggest={suggestMeals} 
        clashes={(m) => clashes(m, prefs)}
        onAddSuggested={(meal) => { 
          actions.addSuggestedMeal(meal)
          return true
        }} 
      />
    )
  } else if (page === 'meal' && meal !== null) {
    content = (
      <MealEditor 
        key={meal.id} 
        meal={meal} 
        shops={knownShops(data)} 
        onAdd={(input) => { return actions.addIngredient(meal.id, input) }} 
        onUpdate={(ingredientId, input) => { return actions.updateIngredient(meal.id, ingredientId, input) }} 
        onDelete={(ingredientId) => { actions.deleteIngredient(meal.id, ingredientId) }} 
        clashes={clashes(meal, prefs)}
        top={<MealRecipe key={meal.id + '-recipe'} recipe={meal.recipe} onSave={(text) => actions.setRecipe(meal.id, text)} write={writeRecipe} onAddIngredients={(items) => { for (const item of items) actions.addIngredient(meal.id, item) }} />}
      >
        <MealTools 
          key={meal.id} 
          meal={meal} 
          onRename={(name) => { 
            const ok = actions.renameMeal(meal.id, name)
            if (ok) {
              // The page will reload with the new name
            }
            return ok
          }} 
          onDelete={() => { 
            const ok = actions.deleteMeal(meal.id)
            if (ok) {
              go('#/menu/meals')
            }
            return ok
          }} 
        />
      </MealEditor>
    )
  } else if (page === 'meal' && meal === null) {
    content = (
      <section aria-labelledby="view-title">
        <h1 id="view-title">Meal not found</h1>
        <p>This meal no longer exists.</p>
      </section>
    )
  } else if (page === 'shopping') {
    content = (
      <ShoppingView
        groups={shoppingList(data)}
        have={haveList(data)}
        extras={liveExtras(data)}
        shops={knownShops(data)}
        onHave={(key) => { actions.toggleHave(key) }}
        onAddExtra={actions.addExtraToWeek}
        onRemoveExtra={(id) => { actions.removeExtraFromWeek(id) }}
      />
    )
  } else if (page === 'extras') {
    content = (
      <ExtrasView
        extras={liveExtras(data)}
        shops={knownShops(data)}
        onAdd={actions.addExtra}
        onUpdate={actions.updateExtra}
        onDelete={(id) => { actions.deleteExtra(id) }}
      />
    )
  } else if (page === 'bulk') {
    content = (
      <BulkView
        data={data}
        hasGeminiKey={props.geminiKey !== ''}
        ask={(prompt) => askGemini(props.fetchFn, props.geminiKey, prompt)}
        onApply={(list) => {
          const undo = actions.applyBulk(list)
          if (undo === null) return false
          setBulkUndo(undo)
          return true
        }}
        onUndo={() => {
          if (bulkUndo === null || !actions.undoBulk(bulkUndo)) return false
          setBulkUndo(null)
          return true
        }}
        canUndo={bulkUndo !== null}
      />
    )
  } else if (page === 'dates') {
    content = (
      <DatesView 
        items={weekItems(data)} 
        listener={listener} 
        readWithAi={readWithAi} 
        today={today} 
        onRecord={actions.recordDates} 
      />
    )
  } else if (page === 'transfer') {
    content = (
      <MenuTransferView 
        onExport={() => { 
          const todayStr = today
          downloadText(document, 'menu-backup-' + todayStr + '.json', exportJson(data), 'application/json')
        }} 
        onRestore={actions.restore} 
        message={api.message} 
        aiPanel={<AskAiPanel appName="Menu planner" schemaUrl={new URL('schemas/menu.schema.json', document.baseURI).href} task="change-data" current={data} context={menuContext(data)} askGemini={props.geminiKey === '' ? undefined : (prompt: string) => askGemini(props.fetchFn, props.geminiKey, prompt)} isFile={canParse(parseJson)} today={today} onApply={(text: string) => { const r = actions.applyAnswer(text); if (r === null) return null; setAnswerUndo(r.undo); return r.count }} onUndo={() => { if (answerUndo === null || !actions.undoAnswer(answerUndo)) return false; setAnswerUndo(null); return true }} pages={data.pages} onSavePage={actions.savePage} onRenamePage={actions.renamePage} onDeletePage={actions.deletePage} />}
      />
    )
  } else if (page === 'settings') {
    content = (
      <>
        <MenuSettingsView 
          storeLabel={store.label} 
          canUseFolder={props.canUseFolder} 
          onUseBrowser={props.onUseBrowser} 
          onUseFolder={props.onUseFolder} 
          onUseDrive={props.onUseDrive} 
          hasGeminiKey={props.geminiKey !== ''} 
          onGeminiKey={props.onGeminiKey} 
        />
        <FoodPrefs prefs={prefs} onSave={actions.setPrefs} />
        <SharePanel appName="Menu planner" sharing={sharing} syncedAt={api.syncedAt} onSyncNow={api.syncNow} />
      </>
    )
  } else if (page === 'accept') {
    content = (
      <AcceptShareView 
        appName="Menu planner" 
        sharing={sharing} 
        fileId={route.params.file ?? ''} 
        from={route.params.from ?? ''} 
        onAccepted={() => { api.syncNow(); go('#/menu/settings') }} 
      />
    )
  } else if (page === 'guide') {
    content = <MenuGuideView />
  } else if (page === 'how-it-works') {
    content = <MenuHowItWorksView />
  }

  return (
    <div className={drawer.open ? 'planner menu-open' : 'planner'}>
      <MenuTopBar menuOpen={drawer.open} onMenu={drawer.toggle} saveState={api.saveState} />
      <div className="planner-body">
        <MenuNav picked={week?.mealIds.length ?? 0} meals={liveMeals(data).length} current={page === 'meal' ? 'meals' : page} onPick={drawer.close} />
        {drawer.open && <div className="backdrop" aria-hidden="true" onClick={drawer.dismiss} />}
        <main id="main" className="planner-main" tabIndex={-1} inert={drawer.open}>
          {api.message !== '' && page !== 'transfer' && <p role="alert" className="message">{api.message} <button type="button" onClick={api.clearMessage}>Dismiss</button></p>}
          {api.saveState === 'failed' && <p role="alert" className="message">Your last change could not be saved. Check where your meals are saved in Settings.</p>}
          {content}
        </main>
      </div>
    </div>
  )
}
```
`TextStore`, `Route`, `FetchLike` and `SharingApi` are used only in `MenuAppProps`. No `any` anywhere.

## Out of scope
Choosing the storage (the app does that), the stylesheet.
