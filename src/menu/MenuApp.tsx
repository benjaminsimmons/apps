import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { JSX } from 'react'
import type { FetchLike } from '../shared/driveStore.ts'
import { routeHash, type Route } from '../shared/router.ts'
import { useDrawer } from '../shared/drawer.ts'
import type { TextStore } from '../shared/storage.ts'
import { newId } from '../shared/ids.ts'
import { askGemini } from '../shared/gemini.ts'
import { live } from '../shared/records.ts'
import type { SharingApi } from '../shared/sharing.ts'
import { SharePanel } from '../shared/SharePanel.tsx'
import { AcceptShareView } from '../shared/AcceptShareView.tsx'
import { ChangesPage } from '../shared/ChangesPage.tsx'
import { ShareProvider } from '../shared/ShareContext.tsx'
import { SHARE_MEALS } from './shareMeals.ts'
import { browserListener, type Listener } from '../shared/speech.ts'
import { weekMeals } from './week.ts'
import { aheadCount } from './slots.ts'
import { currentWeek, planNumber } from './currentWeek.ts'
import { chosenRange, type ChosenDays } from './shopDays.ts'
import { inPlan, planAt, planPhrase } from './plans.ts'
import { places, planRows } from './planRows.ts'
import { PlanPicker } from './PlanPicker.tsx'
import { PlanSettings } from './PlanSettings.tsx'
import { liveMeals } from './views.ts'
import { shopNames } from './shops.ts'
import { ShopsList } from './ShopsList.tsx'
import { ReceiptView } from './ReceiptView.tsx'
import { TakeawaysPage } from './TakeawaysPage.tsx'
import { receiptRows, toBuy } from './receipt.ts'
import { useMenu, type Change } from './useMenu.ts'
import { menuActions } from './actions.ts'
import { savedWeekActions } from './savedWeekActions.ts'
import { MenuTopBar } from './MenuTopBar.tsx'
import { MenuNav } from './MenuNav.tsx'
import { WeekPage } from './WeekPage.tsx'
import { PickPage } from './PickPage.tsx'
import { MealsPage } from './MealsPage.tsx'
import { MealPage } from './MealPage.tsx'
import { ShoppingPage } from './ShoppingPage.tsx'
import { DatesPage } from './DatesPage.tsx'
import { MenuTransferPage } from './MenuTransferPage.tsx'
import { MenuSettingsView } from './MenuSettingsView.tsx'
import { MenuGuideView } from './MenuGuideView.tsx'
import { MenuHowItWorksView } from './MenuHowItWorksView.tsx'
import { currentPrefs } from './prefs.ts'
import { FoodPrefs } from './FoodPrefs.tsx'
import { liveExtras } from './extras.ts'
import type { MenuBulkUndo } from './bulk.ts'
import { FreezerPage } from './FreezerPage.tsx'
import { ExtrasView } from './ExtrasView.tsx'
import { BulkView } from './BulkView.tsx'
import { useNavHidden } from './navPanel.ts'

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
  const api = useMenu(store, props.clock, props.sharing)
  const { data, today } = api
  const actions = useMemo(() => menuActions(api.run, newId), [api.run])
  /** The week chosen on This week, Pick meals and Best-before dates, by its number, so it stays the same one when the next starts. */
  const [chosen, setChosen] = useState(0)
  const week = currentWeek(data)
  const first = week === null ? 0 : planNumber(week)
  const ahead = Math.max(0, Math.min(chosen - first, aheadCount(data)))
  /** The days chosen on the shopping list, for a receipt scanned after it too. */
  const [shopDays, setShopDays] = useState<ChosenDays | null>(null)
  const range = chosenRange(data, shopDays)
  const run = api.run
  const planRun = useCallback((change: Change) => run((d, now) => inPlan(d, ahead, (plan) => change(plan, now))), [run, ahead])
  const planActions = useMemo(() => menuActions(planRun, newId), [planRun])
  const savedWeeks = useMemo(() => savedWeekActions(planRun, newId), [planRun])
  const inChosen = planAt(data, ahead)
  const plans = <PlanPicker rows={planRows(data)} ahead={ahead} onChoose={(n) => setChosen(first + n)} />
  const drawer = useDrawer(route, 'menu-nav')
  const [navHidden, setNavHidden] = useNavHidden()
  const toggled = useRef(false)
  useEffect(() => {
    if (!toggled.current) return
    toggled.current = false
    document.querySelector<HTMLElement>(navHidden ? 'button.nav-show' : 'button.nav-hide')?.focus()
  }, [navHidden])
  const hideNav = (hidden: boolean) => { toggled.current = true; setNavHidden(hidden) }
  const [bulkUndo, setBulkUndo] = useState<MenuBulkUndo | null>(null)
  const [listener] = useState<Listener | null>(() => (props.listener !== undefined ? props.listener : browserListener(window)))
  const known = ['pick', 'meals', 'meal', 'shopping', 'receipt', 'takeaways', 'extras', 'freezer', 'freezer-item', 'bulk', 'dates', 'transfer', 'settings', 'guide', 'how-it-works', 'accept', 'changes']
  const page = known.includes(route.view) ? route.view : 'week'
  const meal = page === 'meal' ? live(data.meals).find((m) => m.id === route.id) ?? null : null
  const clearMessage = api.clearMessage
  useEffect(() => { clearMessage() }, [page, route.id, route.params.slot, clearMessage])
  // `content` starts as null, so it is always assigned; every page branch below sets it, one branch per page, as in the rules.
  let content: JSX.Element | null = null

  if (!api.loaded) {
    content = <p role="status">Loading your meals…</p>
  } else if (page === 'week') {
    content = <WeekPage all={data} data={inChosen} ahead={ahead} today={today} actions={planActions} current={actions} plans={plans} />
  } else if (page === 'pick') {
    content = <PickPage all={data} data={inChosen} ahead={ahead} today={today} slot={route.params.slot} actions={planActions} savedWeeks={savedWeeks} plans={plans} />
  } else if (page === 'meals') {
    content = <MealsPage data={data} today={today} actions={actions} geminiKey={props.geminiKey} fetchFn={props.fetchFn}
      onMade={(id) => go(routeHash({ app: 'menu', view: 'meal', id }))} />
  } else if (page === 'meal') {
    content = <MealPage data={data} meal={meal} actions={actions} geminiKey={props.geminiKey} fetchFn={props.fetchFn}
      onCopied={(id) => go(routeHash({ app: 'menu', view: 'meal', id }))} onDeleted={() => go('#/menu/meals')} />
  } else if (page === 'shopping') {
    content = <ShoppingPage data={data} actions={actions} chosen={shopDays} onChoose={setShopDays} />
  } else if (page === 'receipt') {
    content = <ReceiptView shops={shopNames(data)} toBuy={toBuy(data, range)} hasGeminiKey={props.geminiKey !== ''}
      ask={(prompt, files) => askGemini(props.fetchFn, props.geminiKey, prompt, undefined, files)} rowsFor={(items) => receiptRows(items, data, range)} onSave={(rows, shop) => actions.saveReceipt(rows, shop, range ?? undefined)} />
  } else if (page === 'takeaways') {
    content = <TakeawaysPage prefs={currentPrefs(data)} geminiKey={props.geminiKey} fetchFn={props.fetchFn} />
  } else if (page === 'extras') {
    content = <ExtrasView extras={liveExtras(data)} shops={shopNames(data)} onAdd={actions.addExtra} onUpdate={actions.updateExtra}
      onDelete={(id) => { actions.deleteExtra(id) }} />
  } else if (page === 'freezer' || page === 'freezer-item') {
    content = <FreezerPage data={data} itemId={page === 'freezer-item' ? route.id ?? '' : null} today={today} actions={actions.freezer} geminiKey={props.geminiKey} fetchFn={props.fetchFn}
      onShow={(id) => go(id === null ? '#/menu/freezer' : routeHash({ app: 'menu', view: 'freezer-item', id }))} />
  } else if (page === 'bulk') {
    content = (
      <BulkView data={data} hasGeminiKey={props.geminiKey !== ''} canUndo={bulkUndo !== null}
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
      />
    )
  } else if (page === 'dates') {
    content = <DatesPage data={inChosen} week={planPhrase(data, ahead)} plans={plans} today={today} actions={planActions} listener={listener} geminiKey={props.geminiKey} fetchFn={props.fetchFn} />
  } else if (page === 'transfer') {
    content = <MenuTransferPage data={data} today={today} actions={actions} message={api.message} geminiKey={props.geminiKey} fetchFn={props.fetchFn} />
  } else if (page === 'settings') {
    content = (
      <>
        <MenuSettingsView storeLabel={store.label} canUseFolder={props.canUseFolder} onUseBrowser={props.onUseBrowser}
          onUseFolder={props.onUseFolder} onUseDrive={props.onUseDrive} hasGeminiKey={props.geminiKey !== ''} onGeminiKey={props.onGeminiKey} />
        <PlanSettings data={data} onSave={actions.setPlan} />
        <FoodPrefs prefs={currentPrefs(data)} onSave={actions.setPrefs} />
        <ShopsList shops={shopNames(data)} onAdd={actions.addShop} onRename={actions.renameShop}
          onMove={(name, step) => { actions.moveShop(name, step) }} onDelete={(name) => { actions.deleteShop(name) }} />
        <SharePanel appName="Menu planner" share={api.share} syncedAt={api.syncedAt} onSyncNow={api.syncNow} />
      </>
    )
  } else if (page === 'changes') {
    content = <ChangesPage app={SHARE_MEALS} share={api.share} />
  } else if (page === 'accept') {
    content = <AcceptShareView appName="Menu planner" share={api.share} fileId={route.params.file ?? ''} from={route.params.from ?? ''}
      onAccepted={() => { api.syncNow(); go('#/menu/settings') }} />
  } else if (page === 'guide') {
    content = <MenuGuideView />
  } else if (page === 'how-it-works') {
    content = <MenuHowItWorksView />
  }

  return (
    <ShareProvider app="menu" share={api.share}>
    <div className={'planner' + (drawer.open ? ' menu-open' : '') + (navHidden ? ' nav-hidden' : '')}>
      <MenuTopBar menuOpen={drawer.open} onMenu={drawer.toggle} saveState={api.saveState} />
      <div className="planner-body">
        <MenuNav picked={weekMeals(data).length} places={places(data)} meals={liveMeals(data).length} current={page === 'meal' ? 'meals' : page === 'freezer-item' ? 'freezer' : page} onPick={drawer.close}
          onHide={() => { hideNav(true) }} />
        {drawer.open && <div className="backdrop" aria-hidden="true" onClick={drawer.dismiss} />}
        <main id="main" className="planner-main" tabIndex={-1} inert={drawer.open}>
          {navHidden && <button type="button" className="nav-show secondary" aria-controls="menu-nav" aria-expanded="false" onClick={() => { hideNav(false) }}>Show menu</button>}
          {api.message !== '' && page !== 'transfer' && <p role="alert" className="message">{api.message} <button type="button" onClick={api.clearMessage}>Dismiss</button></p>}
          {api.saveState === 'failed' && <p role="alert" className="message">Your last change could not be saved. Check where your meals are saved in Settings.</p>}
          {content}
        </main>
      </div>
    </div>
    </ShareProvider>
  )
}
