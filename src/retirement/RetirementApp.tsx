import { useEffect, useMemo, type JSX } from 'react'
import type { TextStore } from '../shared/storage.ts'
import type { SharingApi } from '../shared/sharing.ts'
import { SharePanel } from '../shared/SharePanel.tsx'
import { AcceptShareView } from '../shared/AcceptShareView.tsx'
import { ChangesPage } from '../shared/ChangesPage.tsx'
import { ShareProvider } from '../shared/ShareContext.tsx'
import { SHARE_SCENARIOS } from './shareScenarios.ts'
import type { Route } from '../shared/router.ts'
import { routeHash } from '../shared/router.ts'
import { newId } from '../shared/ids.ts'
import { downloadText } from '../shared/download.ts'
import { useDrawer } from '../shared/drawer.ts'
import { StoreChoices } from '../shared/StoreChoices.tsx'
import { TopBar } from '../shared/TopBar.tsx'
import { useRetirement } from './useRetirement.ts'
import { retirementActions, GONE, liveScenarios, startRates } from './scenarios.ts'
import { exportCsv, exportJson } from './transfer.ts'
import { RetirementMenu } from './RetirementMenu.tsx'
import { PlanPage } from './PlanPage.tsx'
import { ScenariosPage } from './ScenariosPage.tsx'
import { RetirementTransferView } from './RetirementTransferView.tsx'
import { RetirementSettingsView } from './RetirementSettingsView.tsx'
import { RetirementGuideView } from './RetirementGuideView.tsx'
import { ChecksPage } from './ChecksPage.tsx'
import { RetirementHowItWorksView } from './RetirementHowItWorksView.tsx'

export interface RetirementAppProps {
  store: TextStore
  route: Route
  canUseFolder: boolean
  onUseBrowser: () => void
  onUseFolder: () => void
  onUseDrive: (() => void) | null
  go: (hash: string) => void
  /** Sharing with other people through Google Drive; null or not given when the app is not saved in Drive. */
  sharing?: SharingApi | null
  /** For tests; the hook's own clock when not given. */
  clock?: () => Date
}

const PAGES = ['scenarios', 'scenario', 'transfer', 'settings', 'guide', 'how-it-works', 'checks', 'accept', 'changes']

export function RetirementApp(props: RetirementAppProps): JSX.Element {
  const { store, route, go } = props
  const api = useRetirement(store, props.clock, props.sharing)
  const { data, today, clearMessage } = api
  const actions = useMemo(() => retirementActions(api.run, newId), [api.run])
  const drawer = useDrawer(route, 'retirement-menu')
  const scenarios = liveScenarios(data)
  const page = PAGES.includes(route.view) ? route.view : 'new'
  const scenario = page === 'scenario' ? scenarios.find((s) => s.id === route.id) ?? null : null
  useEffect(() => { clearMessage() }, [page, route.id, clearMessage])

  const spreadsheet = () => downloadText(document, 'retirement-scenarios-' + today + '.csv', '\uFEFF' + exportCsv(data), 'text/csv')
  let content: JSX.Element
  if (page === 'scenarios') content = <ScenariosPage scenarios={scenarios} actions={actions} onSpreadsheet={spreadsheet} />
  else if (page === 'transfer') {
    content = <RetirementTransferView onSpreadsheet={spreadsheet} onRestore={actions.restore} message={api.message}
      onBackup={() => downloadText(document, 'retirement-backup-' + today + '.json', exportJson(data), 'application/json')} />
  } else if (page === 'settings') {
    content = (
      <>
        <RetirementSettingsView rates={startRates(data)} onSave={actions.setRates}>
          <StoreChoices things="scenarios" storeLabel={store.label} canUseFolder={props.canUseFolder}
            onUseBrowser={props.onUseBrowser} onUseFolder={props.onUseFolder} onUseDrive={props.onUseDrive} />
        </RetirementSettingsView>
        <SharePanel appName="Retirement planner" share={api.share} syncedAt={api.syncedAt} onSyncNow={api.syncNow} />
      </>
    )
  } else if (page === 'changes') {
    content = <ChangesPage app={SHARE_SCENARIOS} share={api.share} />
  } else if (page === 'accept') {
    content = <AcceptShareView appName="Retirement planner" share={api.share} fileId={route.params.file ?? ''} from={route.params.from ?? ''}
      onAccepted={() => { api.syncNow(); go('#/retirement/settings') }} />
  } else if (page === 'guide') content = <RetirementGuideView />
  else if (page === 'how-it-works') content = <RetirementHowItWorksView />
  else if (page === 'checks') content = <ChecksPage scenarios={scenarios} />
  else if (page === 'scenario' && scenario === null) content = <><h1>Scenario</h1><p className="empty">{GONE} <a href="#/retirement/scenarios">See your scenarios</a></p></>
  else content = <PlanPage key={scenario?.id ?? 'new'} scenario={scenario} rates={startRates(data)} actions={actions} onAdded={(id) => go(routeHash({ app: 'retirement', view: 'scenario', id }))} />

  return (
    <ShareProvider app="retirement" share={api.share}>
    <div className={drawer.open ? 'planner menu-open' : 'planner'}>
      <TopBar menuOpen={drawer.open} onMenu={drawer.toggle} saveState={api.saveState} brand="Retirement planner" brandHref="#/retirement" controls="retirement-menu" />
      <div className="planner-body">
        <RetirementMenu scenarios={scenarios} current={scenario !== null ? 'scenario:' + scenario.id : page} onPick={drawer.close} />
        {drawer.open && <div className="backdrop" aria-hidden="true" onClick={drawer.dismiss} />}
        <main id="main" className="planner-main" tabIndex={-1} inert={drawer.open}>
          {api.message !== '' && page !== 'transfer' && <p role="alert" className="message">{api.message} <button type="button" onClick={clearMessage}>Dismiss</button></p>}
          {api.saveState === 'failed' && <p role="alert" className="message">Your last change could not be saved. Check where your scenarios are saved in Settings.</p>}
          {api.loaded ? content : <p role="status">Loading your scenarios…</p>}
        </main>
      </div>
    </div>
    </ShareProvider>
  )
}
