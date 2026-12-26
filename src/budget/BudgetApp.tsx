import { useEffect, useMemo, type JSX } from 'react'
import type { TextStore } from '../shared/storage.ts'
import type { Route } from '../shared/router.ts'
import { routeHash } from '../shared/router.ts'
import { newId } from '../shared/ids.ts'
import { downloadText } from '../shared/download.ts'
import { useDrawer } from '../shared/drawer.ts'
import { StoreChoices } from '../shared/StoreChoices.tsx'
import { TopBar } from '../shared/TopBar.tsx'
import { useBudget } from './useBudget.ts'
import { budgetActions, GONE, liveScenarios, startRates } from './scenarios.ts'
import { exportCsv, exportJson } from './transfer.ts'
import { BudgetMenu } from './BudgetMenu.tsx'
import { PlanPage } from './PlanPage.tsx'
import { ScenariosPage } from './ScenariosPage.tsx'
import { BudgetTransferView } from './BudgetTransferView.tsx'
import { BudgetSettingsView } from './BudgetSettingsView.tsx'
import { BudgetGuideView } from './BudgetGuideView.tsx'
import { BudgetHowItWorksView } from './BudgetHowItWorksView.tsx'

export interface BudgetAppProps {
  store: TextStore
  route: Route
  canUseFolder: boolean
  onUseBrowser: () => void
  onUseFolder: () => void
  onUseDrive: (() => void) | null
  go: (hash: string) => void
  /** For tests; the hook's own clock when not given. */
  clock?: () => Date
}

const PAGES = ['scenarios', 'scenario', 'transfer', 'settings', 'guide', 'how-it-works']

export function BudgetApp(props: BudgetAppProps): JSX.Element {
  const { store, route, go } = props
  const api = useBudget(store, props.clock)
  const { data, today, clearMessage } = api
  const actions = useMemo(() => budgetActions(api.run, newId), [api.run])
  const drawer = useDrawer(route, 'budget-menu')
  const scenarios = liveScenarios(data)
  const page = PAGES.includes(route.view) ? route.view : 'new'
  const scenario = page === 'scenario' ? scenarios.find((s) => s.id === route.id) ?? null : null
  useEffect(() => { clearMessage() }, [page, route.id, clearMessage])

  const spreadsheet = () => downloadText(document, 'retirement-scenarios-' + today + '.csv', '\uFEFF' + exportCsv(data), 'text/csv')
  let content: JSX.Element
  if (page === 'scenarios') content = <ScenariosPage scenarios={scenarios} actions={actions} onSpreadsheet={spreadsheet} />
  else if (page === 'transfer') {
    content = <BudgetTransferView onSpreadsheet={spreadsheet} onRestore={actions.restore} message={api.message}
      onBackup={() => downloadText(document, 'retirement-backup-' + today + '.json', exportJson(data), 'application/json')} />
  } else if (page === 'settings') {
    content = (
      <BudgetSettingsView rates={startRates(data)} onSave={actions.setRates}>
        <StoreChoices things="scenarios" storeLabel={store.label} canUseFolder={props.canUseFolder}
          onUseBrowser={props.onUseBrowser} onUseFolder={props.onUseFolder} onUseDrive={props.onUseDrive} />
      </BudgetSettingsView>
    )
  } else if (page === 'guide') content = <BudgetGuideView />
  else if (page === 'how-it-works') content = <BudgetHowItWorksView />
  else if (page === 'scenario' && scenario === null) content = <><h1>Scenario</h1><p className="empty">{GONE} <a href="#/budget/scenarios">See your scenarios</a></p></>
  else content = <PlanPage key={scenario?.id ?? 'new'} scenario={scenario} rates={startRates(data)} actions={actions} onAdded={(id) => go(routeHash({ app: 'budget', view: 'scenario', id }))} />

  return (
    <div className={drawer.open ? 'planner menu-open' : 'planner'}>
      <TopBar menuOpen={drawer.open} onMenu={drawer.toggle} saveState={api.saveState} brand="Retirement planner" brandHref="#/budget" controls="budget-menu" />
      <div className="planner-body">
        <BudgetMenu scenarios={scenarios} current={scenario !== null ? 'scenario:' + scenario.id : page} onPick={drawer.close} />
        {drawer.open && <div className="backdrop" aria-hidden="true" onClick={drawer.dismiss} />}
        <main id="main" className="planner-main" tabIndex={-1} inert={drawer.open}>
          {api.message !== '' && page !== 'transfer' && <p role="alert" className="message">{api.message} <button type="button" onClick={clearMessage}>Dismiss</button></p>}
          {api.saveState === 'failed' && <p role="alert" className="message">Your last change could not be saved. Check where your scenarios are saved in Settings.</p>}
          {api.loaded ? content : <p role="status">Loading your scenarios…</p>}
        </main>
      </div>
    </div>
  )
}
