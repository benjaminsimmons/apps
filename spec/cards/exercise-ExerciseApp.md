# exercise ExerciseApp.tsx

**File:** `src/exercise/ExerciseApp.tsx`
**Tests:** `tests/exercise-ExerciseApp.test.tsx`
**Depends on:** `src/shared/driveStore.ts`, `src/shared/router.ts`, `src/shared/drawer.ts`, `src/shared/storage.ts`, `src/shared/ids.ts`, `src/exercise/starter.ts`, `src/exercise/views.ts`, `src/exercise/useExercise.ts`, `src/exercise/actions.ts`, `src/exercise/ExerciseTopBar.tsx`, `src/exercise/ExerciseNav.tsx`, `src/exercise/TodayView.tsx`, `src/exercise/PlansPage.tsx`, `src/exercise/TemplatesView.tsx`, `src/exercise/LibraryPage.tsx`, `src/exercise/ProgressView.tsx`, `src/exercise/TypesView.tsx`, `src/exercise/ExerciseTransferPage.tsx`, `src/exercise/ExerciseSettingsView.tsx`, `src/exercise/ExerciseGuideView.tsx`, `src/exercise/ExerciseHowItWorksView.tsx`

## Purpose
The Exercise planner's page: the top bar, the side menu, and the page the address names. It works like the Menu
and Trip planners' pages, so the apps feel the same.

## Interface
```ts
import type { JSX } from 'react'
import type { FetchLike } from '../shared/driveStore.ts'
import type { Route } from '../shared/router.ts'
import type { TextStore } from '../shared/storage.ts'

export interface ExerciseAppProps {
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
}

export function ExerciseApp(props: ExerciseAppProps): JSX.Element
```

## Rules
- **layout**: a `<div>` whose className is `planner`, plus ` menu-open` while the menu is open, holding `ExerciseTopBar`, then `<div className="planner-body">` holding `ExerciseNav`, the backdrop (only while the menu is open), then `<main id="main" className="planner-main" tabIndex={-1} inert={drawer.open}>`.
- **menu**: the menu's state is `const drawer = useDrawer(route, 'exercise-nav')` from `../shared/drawer.ts`, which starts closed, closes on every page change and handles Escape. The top bar's button calls `drawer.toggle`, a menu link (`onPick`) calls `drawer.close`, and the backdrop calls `drawer.dismiss`. While it is open, `main` has `inert={drawer.open}`, so Tab never reaches the page behind the menu. `main` also has `tabIndex={-1}`, so dismissing a notice can hand it the keyboard. No `menuOpen` state or Escape handler of its own.
- **loading**: until `api.loaded` is true, `main` shows only `<p role="status">` reading `Loading your exercise plans…`.
- **pages**: `route.view` picks the page: `plans` (a plan's page when `route.id` is not null, otherwise the plans list), `library` (an exercise's page when `route.id` is not null, otherwise the library), `progress`, `templates`, `types`, `transfer`, `settings`, `guide` or `how-it-works`. Anything else, `''` included, is the today page.
- **today-page**: `<TodayView today={today} items={todayItems(data, today)} planInUse={livePlans(data).some((p) => p.active)} onLog={actions.addLog} />`.
- **plans-page**: `PlansPage` with `planId={route.id}`; `onMade(id)` goes to the plan's page and `onDeleted` to `'#/exercise/plans'`.
- **library-page**: `LibraryPage` with `exerciseId={route.id}`; `onDeleted` goes to `'#/exercise/library'`.
- **progress-page**: `<ProgressView rows={progressRows(data)} />`.
- **templates-page**: `<TemplatesView templates={TEMPLATES} onUse={…} />`; using one calls `actions.applyTemplate(template)` and, when that gives an id, goes to `planHash(id)`.
- **types-page**: `<TypesView types={liveTypes(data)} usesOf={(id) => typeUses(data, id)} onAdd={actions.addType} onDelete={(id) => { actions.deleteType(id) }} />`.
- **transfer-page**: `ExerciseTransferPage` with the data, `today` from `useExercise`, the actions and `api.message`.
- **settings-page**: `<ExerciseSettingsView storeLabel={store.label} … hasGeminiKey={geminiKey !== ''} />` with the store and key props passed through.
- **messages**: when `api.message` is not empty and the page is not `transfer` (which shows it under the button pressed), `main` starts with `<p role="alert" className="message">` with it and a `type="button"` button `Dismiss` that calls `api.clearMessage()`. When `api.saveState` is `'failed'`, `<p role="alert" className="message">` reading `Your last change could not be saved. Check where your exercise plans are saved in Settings.`
- **page-change**: an effect on the page and `route.id` calls `api.clearMessage()`, so a message never follows you to another page.
- **current**: the menu's `current` is the page's name (`today` for the today page); a plan's page is `'plans'` and an exercise's page is `'library'`. The menu's counts are `livePlans(data).length` and `liveExercises(data).length`.

## Out of scope
Choosing the storage (the app does that), the stylesheet.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { useEffect, useMemo } from 'react'
import type { JSX } from 'react'
import type { FetchLike } from '../shared/driveStore.ts'
import { routeHash, type Route } from '../shared/router.ts'
import { useDrawer } from '../shared/drawer.ts'
import type { TextStore } from '../shared/storage.ts'
import { newId } from '../shared/ids.ts'
import { TEMPLATES } from './starter.ts'
import { liveExercises, livePlans, liveTypes, progressRows, todayItems, typeUses } from './views.ts'
import { useExercise } from './useExercise.ts'
import { exerciseActions } from './actions.ts'
import { ExerciseTopBar } from './ExerciseTopBar.tsx'
import { ExerciseNav } from './ExerciseNav.tsx'
import { TodayView } from './TodayView.tsx'
import { PlansPage } from './PlansPage.tsx'
import { TemplatesView } from './TemplatesView.tsx'
import { LibraryPage } from './LibraryPage.tsx'
import { ProgressView } from './ProgressView.tsx'
import { TypesView } from './TypesView.tsx'
import { ExerciseTransferPage } from './ExerciseTransferPage.tsx'
import { ExerciseSettingsView } from './ExerciseSettingsView.tsx'
import { ExerciseGuideView } from './ExerciseGuideView.tsx'
import { ExerciseHowItWorksView } from './ExerciseHowItWorksView.tsx'

export interface ExerciseAppProps {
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
}

export function ExerciseApp(props: ExerciseAppProps): JSX.Element {
  const { store, route, go } = props
  const api = useExercise(store, props.clock)
  const { data, today } = api
  const actions = useMemo(() => exerciseActions(api.run, newId), [api.run])
  const drawer = useDrawer(route, 'exercise-nav')
  const known = ['plans', 'library', 'progress', 'templates', 'types', 'transfer', 'settings', 'guide', 'how-it-works']
  const page = known.includes(route.view) ? route.view : 'today'
  const clearMessage = api.clearMessage
  useEffect(() => { clearMessage() }, [page, route.id, clearMessage])
  const planHash = (id: string) => routeHash({ app: 'exercise', view: 'plans', id })
  // `content` starts as null, so it is always assigned; every page branch below sets it, one branch per page, as in the rules.
  let content: JSX.Element | null = null

  if (page === 'today') {
    content = <TodayView today={today} items={todayItems(data, today)} planInUse={livePlans(data).some((p) => p.active)} onLog={actions.addLog} />
  } else if (page === 'plans') {
    content = <PlansPage data={data} planId={route.id} actions={actions} geminiKey={props.geminiKey} fetchFn={props.fetchFn}
      onMade={(id) => go(planHash(id))} onDeleted={() => go('#/exercise/plans')} />
  } else if (page === 'library') {
    content = <LibraryPage data={data} exerciseId={route.id} today={today} actions={actions} geminiKey={props.geminiKey} fetchFn={props.fetchFn}
      onDeleted={() => go('#/exercise/library')} />
  } else if (page === 'progress') {
    content = <ProgressView rows={progressRows(data)} />
  } else if (page === 'templates') {
    content = <TemplatesView templates={TEMPLATES} onUse={(template) => {
      const id = actions.applyTemplate(template)
      if (id !== null) {
        go(planHash(id))
      }
    }} />
  } else if (page === 'types') {
    content = <TypesView types={liveTypes(data)} usesOf={(id) => typeUses(data, id)} onAdd={actions.addType} onDelete={(id) => { actions.deleteType(id) }} />
  } else if (page === 'transfer') {
    content = <ExerciseTransferPage data={data} today={today} actions={actions} message={api.message} geminiKey={props.geminiKey} fetchFn={props.fetchFn} />
  } else if (page === 'settings') {
    content = <ExerciseSettingsView storeLabel={store.label} canUseFolder={props.canUseFolder} onUseBrowser={props.onUseBrowser} onUseFolder={props.onUseFolder} onUseDrive={props.onUseDrive} hasGeminiKey={props.geminiKey !== ''} onGeminiKey={props.onGeminiKey} />
  } else if (page === 'guide') {
    content = <ExerciseGuideView />
  } else if (page === 'how-it-works') {
    content = <ExerciseHowItWorksView />
  }

  return (
    <div className={drawer.open ? 'planner menu-open' : 'planner'}>
      <ExerciseTopBar menuOpen={drawer.open} onMenu={drawer.toggle} saveState={api.saveState} />
      <div className="planner-body">
        <ExerciseNav plans={livePlans(data).length} exercises={liveExercises(data).length} current={page} onPick={drawer.close} />
        {drawer.open && <div className="backdrop" aria-hidden="true" onClick={drawer.dismiss} />}
        <main id="main" className="planner-main" tabIndex={-1} inert={drawer.open}>
          {api.message !== '' && page !== 'transfer' && <p role="alert" className="message">{api.message} <button type="button" onClick={api.clearMessage}>Dismiss</button></p>}
          {api.saveState === 'failed' && <p role="alert" className="message">Your last change could not be saved. Check where your exercise plans are saved in Settings.</p>}
          {api.loaded ? content : <p role="status">Loading your exercise plans…</p>}
        </main>
      </div>
    </div>
  )
}
```
