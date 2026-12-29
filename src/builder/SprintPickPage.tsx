/** The Plan a sprint page ("Sprint planning mode for iphone"): taps only, for the phone as much as the Mac. Choose the
 * Focus plan and the saved search it picks from, then work down Not decided, putting each task In plan or Not in plan;
 * every row offers the two filters it is not in, so any move is one tap, and each saves at once. */
import { useEffect, useState, type JSX } from 'react'
import { routeHash } from '../shared/router.ts'
import type { PlannerData } from '../planner/types.ts'
import { openPlans } from '../planner/planViews.ts'
import { liveSearches } from '../planner/query.ts'
import { FILTERS, pickCounts, pickRows, rememberPlan, searchOf, sizeLine, type PickFilter } from '../planner/sprintPick.ts'
import { PickList } from '../planner/PickList.tsx'

export interface SprintPickPageProps {
  data: PlannerData
  planId: string
  onPick: (planId: string, taskId: string, to: PickFilter) => void
  onSearch: (planId: string, searchId: string | null) => void
  onOpen: (taskId: string) => void
  go: (hash: string) => void
}

const MOVE_LABEL: Record<PickFilter, string> = { undecided: 'Back to not decided', in: 'In plan', out: 'Not in plan' }

export function SprintPickPage({ data, planId, onPick, onSearch, onOpen, go }: SprintPickPageProps): JSX.Element {
  const [filter, setFilter] = useState<PickFilter>('undecided')
  const plans = openPlans(data)
  const plan = plans.find((p) => p.id === planId) ?? plans[0]
  const shown = plan?.id
  useEffect(() => { if (shown !== undefined) rememberPlan(shown, localStorage) }, [shown])
  if (plan === undefined) {
    return (
      <section className="sprint-pick" aria-labelledby="sprint-pick-title">
        <h1 id="sprint-pick-title">Plan a sprint</h1>
        <p>No open Focus plans. Start one from <a href={routeHash({ app: 'builder', view: 'focus' })}>Focus plans</a>.</p>
      </section>
    )
  }
  const searches = liveSearches(data)
  const chosenSearch = searches.find((x) => x.id === searchOf(data, plan.id))
  const counts = pickCounts(data, plan.id)
  const rows = pickRows(data, plan.id, filter).map(({ task, otherPlan }) => ({ task, note: otherPlan === null ? null : 'in "' + otherPlan + '"' }))
  return (
    <section className="sprint-pick" aria-labelledby="sprint-pick-title">
      <h1 id="sprint-pick-title">Plan a sprint</h1>
      <details className="sprint-pick-source" open={chosenSearch === undefined}>
        <summary>{plan.name}{chosenSearch !== undefined && <span> · from "{chosenSearch.name}"</span>}</summary>
        <label htmlFor="sprint-pick-plan">Plan</label>
        <select id="sprint-pick-plan" value={plan.id} onChange={(e) => go(routeHash({ app: 'builder', view: 'sprint-pick', id: e.target.value }))}>
          {plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <label htmlFor="sprint-pick-search">Choose from</label>
        <select id="sprint-pick-search" value={searchOf(data, plan.id) ?? ''} onChange={(e) => onSearch(plan.id, e.target.value === '' ? null : e.target.value)}>
          <option value="">Pick a saved search</option>
          {searches.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        {searches.length === 0 && <p className="hint">No saved search yet? <a href={routeHash({ app: 'builder', view: 'advanced-search' })}>Make one in Advanced search</a>.</p>}
      </details>
      <p className="sprint-pick-size">{sizeLine(data, plan.id)}</p>
      <PickList filters={FILTERS} counts={counts} filter={filter} onFilter={setFilter} rows={rows} moves={MOVE_LABEL}
        onMove={(taskId, to) => onPick(plan.id, taskId, to)} onOpen={onOpen} />
    </section>
  )
}
