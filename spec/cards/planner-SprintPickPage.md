# planner SprintPickPage.tsx

**File:** `src/planner/SprintPickPage.tsx`
**Tests:** `tests/planner-SprintPickPage.test.tsx`
**Depends on:** `src/planner/sprintPick.ts`, `src/planner/planViews.ts`, `src/planner/query.ts`, `src/shared/router.ts`

## Purpose
The Plan a sprint page ("Sprint planning mode for iphone"): choose the plan and its saved search, then tap each task into In plan or Not in plan. Made for the phone.

## Interface
As in the exact code below.

## Rules
- **choose**: a Plan menu of the open plans (changing it goes to that plan's page) and a Choose from menu of saved searches, with a link to Advanced search when there are none.
- **filters**: three buttons, Not decided, In plan and Not in plan, each with its count; Not decided is shown first.
- **rows**: each task's title opens Task details; it shows its size and any other plan it is in, and a button for each filter it is not in, named "<filter>: <title>", that saves the move at once.
- **no-plans**: with no open plan, the page says so and links to Focus plans.

## Out of scope
Writing Planner files other than through the actions.

## Exact code
Tested in a scratch copy; the runner applies it.

```
/** The Plan a sprint page ("Sprint planning mode for iphone"): taps only, for the phone as much as the Mac. Choose the
 * Focus plan and the saved search it picks from, then work down Not decided, putting each task In plan or Not in plan;
 * every row offers the two filters it is not in, so any move is one tap, and each saves at once. */
import { useState, type JSX } from 'react'
import { routeHash } from '../shared/router.ts'
import type { PlannerData } from './types.ts'
import { openPlans } from './planViews.ts'
import { liveSearches } from './query.ts'
import { FILTERS, pickCounts, pickRows, searchOf, sizeLine, type PickFilter } from './sprintPick.ts'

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
  if (plan === undefined) {
    return (
      <section className="sprint-pick" aria-labelledby="sprint-pick-title">
        <h1 id="sprint-pick-title">Plan a sprint</h1>
        <p>No open Focus plans. Start one from <a href={routeHash({ app: 'planner', view: 'focus' })}>Focus plans</a>.</p>
      </section>
    )
  }
  const searches = liveSearches(data)
  const counts = pickCounts(data, plan.id)
  const rows = pickRows(data, plan.id, filter)
  const moves = (['in', 'out', 'undecided'] as PickFilter[]).filter((f) => f !== filter)
  return (
    <section className="sprint-pick" aria-labelledby="sprint-pick-title">
      <h1 id="sprint-pick-title">Plan a sprint</h1>
      <label htmlFor="sprint-pick-plan">Plan</label>
      <select id="sprint-pick-plan" value={plan.id} onChange={(e) => go(routeHash({ app: 'planner', view: 'sprint-pick', id: e.target.value }))}>
        {plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
      <label htmlFor="sprint-pick-search">Choose from</label>
      <select id="sprint-pick-search" value={searchOf(data, plan.id) ?? ''} onChange={(e) => onSearch(plan.id, e.target.value === '' ? null : e.target.value)}>
        <option value="">Pick a saved search</option>
        {searches.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
      {searches.length === 0 && <p className="hint">No saved search yet? <a href={routeHash({ app: 'planner', view: 'advanced-search' })}>Make one in Advanced search</a>.</p>}
      <p className="sprint-pick-size">{sizeLine(data, plan.id)}</p>
      <div className="sprint-pick-filters" role="group" aria-label="Filter">
        {FILTERS.map(({ filter: f, label }) => (
          <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}>{label} {counts[f]}</button>
        ))}
      </div>
      {rows.length === 0 ? <p className="hint">{filter === 'undecided' ? 'Nothing left to decide.' : 'No tasks here.'}</p> : (
        <ul aria-label={FILTERS.find((x) => x.filter === filter)?.label}>
          {rows.map(({ task, otherPlan }) => (
            <li key={task.id}>
              <button type="button" className="link" onClick={() => onOpen(task.id)}>{task.title}</button>
              {task.estimate !== undefined && <span className="size">{task.estimate}</span>}
              {otherPlan !== null && <span className="hint">in "{otherPlan}"</span>}
              <div className="sprint-pick-moves">
                {moves.map((to) => (
                  <button key={to} type="button" className="secondary" aria-label={MOVE_LABEL[to] + ': ' + task.title} onClick={() => onPick(plan.id, task.id, to)}>{MOVE_LABEL[to]}</button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
```
