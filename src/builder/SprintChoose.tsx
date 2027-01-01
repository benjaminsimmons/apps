/** The Choose tasks tab of the Sprints page ("Sprint planning mode for iphone"): taps only, for the phone as much as the
 * Mac. Choose the saved search to pick from, then work down Not decided, putting each task In sprint or Not in sprint;
 * every row offers the two filters it is not in, so any move is one tap, and each saves at once. */
import { useState, type JSX } from 'react'
import { routeHash } from '../shared/router.ts'
import type { PlannerData } from '../planner/types.ts'
import { liveSearches } from '../planner/query.ts'
import { FILTERS, pickCounts, pickRows, searchOf, sizeLine, type PickFilter } from '../planner/sprintPick.ts'
import { PickList } from '../planner/PickList.tsx'

export interface SprintChooseProps {
  data: PlannerData
  planId: string
  onPick: (planId: string, taskId: string, to: PickFilter) => void
  onSearch: (planId: string, searchId: string | null) => void
  onOpen: (taskId: string) => void
}

const MOVE_LABEL: Record<PickFilter, string> = { undecided: 'Back to not decided', in: 'In sprint', out: 'Not in sprint' }

export function SprintChoose({ data, planId, onPick, onSearch, onOpen }: SprintChooseProps): JSX.Element {
  const [filter, setFilter] = useState<PickFilter>('undecided')
  const searches = liveSearches(data)
  const chosen = searches.find((s) => s.id === searchOf(data, planId))
  const rows = pickRows(data, planId, filter).map(({ task, otherPlan }) => ({ task, note: otherPlan === null ? null : 'in "' + otherPlan + '"' }))
  return (
    <div className="sprint-pick">
      <div className="sprint-pick-source">
        <label htmlFor="sprint-pick-search">Choose from</label>
        <select id="sprint-pick-search" value={chosen?.id ?? ''} onChange={(e) => onSearch(planId, e.target.value === '' ? null : e.target.value)}>
          <option value="">Pick a saved search</option>
          {searches.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </div>
      {searches.length === 0 && <p className="hint">No saved search yet? <a href={routeHash({ app: 'builder', view: 'advanced-search' })}>Make one in Advanced search</a>.</p>}
      <p className="sprint-pick-size">{sizeLine(data, planId)}</p>
      <PickList filters={FILTERS} counts={pickCounts(data, planId)} filter={filter} onFilter={setFilter} rows={rows} moves={MOVE_LABEL}
        onMove={(taskId, to) => onPick(planId, taskId, to)} onOpen={onOpen} />
    </div>
  )
}
