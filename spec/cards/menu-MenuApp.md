# menu MenuApp.tsx

**File:** `src/menu/MenuApp.tsx`
**Tests:** `tests/menu-MenuApp.test.tsx`
**Depends on:** `src/shared/driveStore.ts`, `src/shared/router.ts`, `src/shared/drawer.ts`, `src/shared/storage.ts`, `src/shared/ids.ts`, `src/shared/gemini.ts`, `src/shared/records.ts`, `src/shared/sharing.ts`, `src/shared/SharePanel.tsx`, `src/menu/speech.ts`, `src/menu/week.ts`, `src/menu/shopping.ts`, `src/menu/views.ts`, `src/menu/useMenu.ts`, `src/menu/actions.ts`, `src/menu/MenuTopBar.tsx`, `src/menu/MenuNav.tsx`, `src/menu/WeekView.tsx`, `src/menu/PickView.tsx`, `src/menu/MealsPage.tsx`, `src/menu/MealPage.tsx`, `src/menu/ShoppingView.tsx`, `src/menu/DatesPage.tsx`, `src/menu/MenuTransferPage.tsx`, `src/menu/MenuSettingsView.tsx`, `src/menu/MenuGuideView.tsx`, `src/menu/MenuHowItWorksView.tsx`, `src/menu/prefs.ts`, `src/menu/FoodPrefs.tsx`, `src/menu/extras.ts`, `src/menu/bulk.ts`, `src/menu/ExtrasView.tsx`, `src/menu/BulkView.tsx`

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
- **layout**: a `<div>` whose className is `planner`, plus ` menu-open` while the menu is open, holding `MenuTopBar`, then `<div className="planner-body">` holding `MenuNav`, the backdrop (only while the menu is open), then `<main id="main" className="planner-main" tabIndex={-1} inert={drawer.open}>`.
- **menu**: the menu's state is `const drawer = useDrawer(route, 'menu-nav')` from `../shared/drawer.ts`, which starts closed, closes on every page change and handles Escape. The top bar's button calls `drawer.toggle`, a menu link (`onPick`) calls `drawer.close`, and the backdrop calls `drawer.dismiss`. While it is open, `main` has `inert={drawer.open}`, so Tab never reaches the page behind the menu. `main` also has `tabIndex={-1}`, so dismissing a notice can hand it the keyboard. No `menuOpen` state or Escape handler of its own.
- **loading**: until `api.loaded` is true, `main` shows only `<p role="status">` reading `Loading your meals…`.
- **pages**: `route.view` picks the page: `pick`, `meals`, `meal` (the live meal whose id is `route.id`), `shopping`, `extras`, `bulk`, `dates`, `transfer`, `settings`, `guide`, `how-it-works` or `accept`. Anything else, `''` included, is the week page.
- **week-page**: `<WeekView days={planDays(data)} hasDates={…} byHand={week?.byHand ?? false} onMove={(id, step) => { actions.moveMeal(id, step) }} onSort={() => { actions.sortWeek() }} />`, where `week` is `currentWeek(data)` and `hasDates` is true when the week has at least one key in `bestBefore`.
- **pick-page**: `<PickView meals={liveMeals(data)} picked={week?.mealIds ?? []} start={week?.start ?? null} today={today} onToggle={(id) => { actions.togglePick(id) }} onStartWeek={actions.startWeek} />`.
- **meals-page**: `MealsPage`; `onMade(id)` goes to the meal's page.
- **meal-page**: `MealPage` with the live meal whose id is `route.id`, or null; `onDeleted` goes to `'#/menu/meals'`.
- **prefs**: the settings page gets `currentPrefs(data)`; the meal pages work it out themselves.
- **shopping-page**: `<ShoppingView groups={shoppingList(data)} have={haveList(data)} extras={liveExtras(data)} shops={knownShops(data)} onHave={…} onAddExtra={actions.addExtraToWeek} onRemoveExtra={…} />`, where `onHave` calls `actions.toggleHave(key)` and `onRemoveExtra` calls `actions.removeExtraFromWeek(id)` ("Menu planner: edit the shopping list (remove what we have, add extra items)").
- **extras-page**: `<ExtrasView extras={liveExtras(data)} shops={knownShops(data)} onAdd={actions.addExtra} onUpdate={actions.updateExtra} onDelete={…} />`, where `onDelete` calls `actions.deleteExtra(id)`.
- **bulk-page**: `<BulkView data={data} hasGeminiKey={props.geminiKey !== ''} ask={…} onApply={…} onUndo={…} canUndo={bulkUndo !== null} />` : `bulkUndo` is `useState<MenuBulkUndo | null>(null)`, `onApply` keeps what `actions.applyBulk` gives and returns false when it gives null, and `onUndo` calls `actions.undoBulk(bulkUndo)` and clears it.
- **dates-page**: `DatesPage` with the listener.
- **listener**: `listener` is made once, with `useState`, as `props.listener` when it is not `undefined`, otherwise `browserListener(window)`.
- **transfer-page**: `MenuTransferPage` with the data, `today` from `useMenu`, the actions and `api.message`.
- **settings-page**: `<MenuSettingsView storeLabel={store.label} … hasGeminiKey={geminiKey !== ''} />` with the store and key props passed through, then `<FoodPrefs prefs={prefs} onSave={actions.setPrefs} />`, then `<SharePanel appName="Menu planner" sharing={sharing} syncedAt={api.syncedAt} onSyncNow={api.syncNow} />` (#282 (Apps: share an app with another person through Google Drive, merged automatically)).
- **sharing**: `sharing` is `props.sharing ?? null`; the hook is `useMenu(store, props.clock, sharing === null ? undefined : sharing.others)`, so the other person's meals merge in only while sharing through Drive.
- **accept-page**: the page the invite link opens, `#/menu/accept?file=<id>&from=<address>`: `<AcceptShareView appName="Menu planner" sharing={sharing} fileId={route.params.file ?? ''} from={route.params.from ?? ''} … />`, whose `onAccepted` calls `api.syncNow()` and then goes to `'#/menu/settings'`.
- **messages**: when `api.message` is not empty and the page is not `transfer` (which shows it under the button pressed), `main` starts with `<p role="alert" className="message">` with it and a `type="button"` button `Dismiss` that calls `api.clearMessage()`. When `api.saveState` is `'failed'`, `<p role="alert" className="message">` reading `Your last change could not be saved. Check where your meals are saved in Settings.`
- **page-change**: an effect on the page and `route.id` calls `api.clearMessage()`, so a message never follows you to another page.
- **current**: the menu's `current` is the page's name, except that a meal's page is `'meals'`.

## Out of scope
Choosing the storage (the app does that), the stylesheet.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { useEffect, useMemo, useState } from 'react'
import type { JSX } from 'react'
import type { FetchLike } from '../shared/driveStore.ts'
import { routeHash, type Route } from '../shared/router.ts'
import { useDrawer } from '../shared/drawer.ts'
import type { TextStore } from '../shared/storage.ts'
import { newId } from '../shared/ids.ts'
import { askGemini } from '../shared/gemini.ts'
import { live } from '../shared/records.ts'
import type { SharingApi } from '../shared/sharing.ts'
import { AcceptShareView, SharePanel } from '../shared/SharePanel.tsx'
import { browserListener, type Listener } from './speech.ts'
import { currentWeek } from './week.ts'
import { haveList, shoppingList } from './shopping.ts'
import { knownShops, liveMeals, planDays } from './views.ts'
import { useMenu } from './useMenu.ts'
import { menuActions } from './actions.ts'
import { MenuTopBar } from './MenuTopBar.tsx'
import { MenuNav } from './MenuNav.tsx'
import { WeekView } from './WeekView.tsx'
import { PickView } from './PickView.tsx'
import { MealsPage } from './MealsPage.tsx'
import { MealPage } from './MealPage.tsx'
import { ShoppingView } from './ShoppingView.tsx'
import { DatesPage } from './DatesPage.tsx'
import { MenuTransferPage } from './MenuTransferPage.tsx'
import { MenuSettingsView } from './MenuSettingsView.tsx'
import { MenuGuideView } from './MenuGuideView.tsx'
import { MenuHowItWorksView } from './MenuHowItWorksView.tsx'
import { currentPrefs } from './prefs.ts'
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
  const [listener] = useState<Listener | null>(() => (props.listener !== undefined ? props.listener : browserListener(window)))
  const known = ['pick', 'meals', 'meal', 'shopping', 'extras', 'bulk', 'dates', 'transfer', 'settings', 'guide', 'how-it-works', 'accept']
  const page = known.includes(route.view) ? route.view : 'week'
  const week = currentWeek(data)
  const meal = page === 'meal' ? live(data.meals).find((m) => m.id === route.id) ?? null : null
  const clearMessage = api.clearMessage
  useEffect(() => { clearMessage() }, [page, route.id, clearMessage])
  // `content` starts as null, so it is always assigned; every page branch below sets it, one branch per page, as in the rules.
  let content: JSX.Element | null = null

  if (!api.loaded) {
    content = <p role="status">Loading your meals…</p>
  } else if (page === 'week') {
    content = <WeekView days={planDays(data)} hasDates={Object.keys(week?.bestBefore ?? {}).length > 0} byHand={week?.byHand ?? false}
      onMove={(id, step) => { actions.moveMeal(id, step) }} onSort={() => { actions.sortWeek() }} />
  } else if (page === 'pick') {
    content = <PickView meals={liveMeals(data)} picked={week?.mealIds ?? []} start={week?.start ?? null} today={today}
      onToggle={(id) => { actions.togglePick(id) }} onStartWeek={actions.startWeek} />
  } else if (page === 'meals') {
    content = <MealsPage data={data} actions={actions} geminiKey={props.geminiKey} fetchFn={props.fetchFn}
      onMade={(id) => go(routeHash({ app: 'menu', view: 'meal', id }))} />
  } else if (page === 'meal') {
    content = <MealPage data={data} meal={meal} actions={actions} geminiKey={props.geminiKey} fetchFn={props.fetchFn}
      onDeleted={() => go('#/menu/meals')} />
  } else if (page === 'shopping') {
    content = <ShoppingView groups={shoppingList(data)} have={haveList(data)} extras={liveExtras(data)} shops={knownShops(data)}
      onHave={(key) => { actions.toggleHave(key) }} onAddExtra={actions.addExtraToWeek}
      onRemoveExtra={(id) => { actions.removeExtraFromWeek(id) }} />
  } else if (page === 'extras') {
    content = <ExtrasView extras={liveExtras(data)} shops={knownShops(data)} onAdd={actions.addExtra} onUpdate={actions.updateExtra}
      onDelete={(id) => { actions.deleteExtra(id) }} />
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
    content = <DatesPage data={data} today={today} actions={actions} listener={listener} geminiKey={props.geminiKey} fetchFn={props.fetchFn} />
  } else if (page === 'transfer') {
    content = <MenuTransferPage data={data} today={today} actions={actions} message={api.message} geminiKey={props.geminiKey} fetchFn={props.fetchFn} />
  } else if (page === 'settings') {
    content = (
      <>
        <MenuSettingsView storeLabel={store.label} canUseFolder={props.canUseFolder} onUseBrowser={props.onUseBrowser}
          onUseFolder={props.onUseFolder} onUseDrive={props.onUseDrive} hasGeminiKey={props.geminiKey !== ''} onGeminiKey={props.onGeminiKey} />
        <FoodPrefs prefs={currentPrefs(data)} onSave={actions.setPrefs} />
        <SharePanel appName="Menu planner" sharing={sharing} syncedAt={api.syncedAt} onSyncNow={api.syncNow} />
      </>
    )
  } else if (page === 'accept') {
    content = <AcceptShareView appName="Menu planner" sharing={sharing} fileId={route.params.file ?? ''} from={route.params.from ?? ''}
      onAccepted={() => { api.syncNow(); go('#/menu/settings') }} />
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
