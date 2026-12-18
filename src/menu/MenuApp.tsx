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
