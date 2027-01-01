import { useEffect, useMemo } from 'react'
import type { JSX } from 'react'
import type { FetchLike } from '../shared/driveStore.ts'
import type { SharingApi } from '../shared/sharing.ts'
import { SharePanel } from '../shared/SharePanel.tsx'
import { AcceptShareView } from '../shared/AcceptShareView.tsx'
import { ChangesPage } from '../shared/ChangesPage.tsx'
import { ShareProvider } from '../shared/ShareContext.tsx'
import { SHARE_PLANS } from './sharePlans.ts'
import { routeHash, type Route } from '../shared/router.ts'
import { useDrawer } from '../shared/drawer.ts'
import type { TextStore } from '../shared/storage.ts'
import { newId } from '../shared/ids.ts'
import { TEMPLATES } from './templateList.ts'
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
  /** Sharing with other people through Google Drive; null or not given when the app is not saved in Drive. */
  sharing?: SharingApi | null
  /** For tests; the hook's own clock when not given. */
  clock?: () => Date
}

export function ExerciseApp(props: ExerciseAppProps): JSX.Element {
  const { store, route, go } = props
  const api = useExercise(store, props.clock, props.sharing)
  const { data, today } = api
  const actions = useMemo(() => exerciseActions(api.run, newId), [api.run])
  const drawer = useDrawer(route, 'exercise-nav')
  const known = ['plans', 'library', 'progress', 'templates', 'types', 'transfer', 'settings', 'guide', 'how-it-works', 'accept', 'changes']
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
    content = (
      <>
        <ExerciseSettingsView storeLabel={store.label} canUseFolder={props.canUseFolder} onUseBrowser={props.onUseBrowser} onUseFolder={props.onUseFolder} onUseDrive={props.onUseDrive} hasGeminiKey={props.geminiKey !== ''} onGeminiKey={props.onGeminiKey} />
        <SharePanel appName="Exercise planner" share={api.share} syncedAt={api.syncedAt} onSyncNow={api.syncNow} />
      </>
    )
  } else if (page === 'changes') {
    content = <ChangesPage app={SHARE_PLANS} share={api.share} />
  } else if (page === 'accept') {
    content = <AcceptShareView appName="Exercise planner" share={api.share} fileId={route.params.file ?? ''} from={route.params.from ?? ''}
      onAccepted={() => { api.syncNow(); go('#/exercise/settings') }} />
  } else if (page === 'guide') {
    content = <ExerciseGuideView />
  } else if (page === 'how-it-works') {
    content = <ExerciseHowItWorksView />
  }

  return (
    <ShareProvider app="exercise" share={api.share}>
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
    </ShareProvider>
  )
}
