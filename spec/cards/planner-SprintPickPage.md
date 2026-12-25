# planner SprintPickPage.tsx

**File:** `src/planner/SprintPickPage.tsx`
**Tests:** `tests/planner-SprintPickPage.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/sprintPick.ts`, `src/planner/planViews.ts`, `src/planner/query.ts`, `src/shared/router.ts`, `src/planner/PickList.tsx`

## Purpose
The Plan a sprint page ("Sprint planning mode for iphone"): choose the plan and its saved search, then tap each task into In plan or Not in plan. Made for the phone.

## Interface
```ts
import type { JSX } from 'react'
import type { PlannerData } from './types.ts'
import type { PickFilter } from './sprintPick.ts'

export interface SprintPickPageProps {
  data: PlannerData
  planId: string
  onPick: (planId: string, taskId: string, to: PickFilter) => void
  onSearch: (planId: string, searchId: string | null) => void
  onOpen: (taskId: string) => void
  go: (hash: string) => void
}

export function SprintPickPage(props: SprintPickPageProps): JSX.Element
```

## Rules
- **choose**: a Plan menu of the open plans (changing it goes to that plan's page) and a Choose from menu of saved searches, with a link to Advanced search when there are none.
- **filters**: three buttons, Not decided, In plan and Not in plan, each with its count; Not decided is shown first.
- **rows**: each task's title opens Task details; it shows its size and any other plan it is in, and a button for each filter it is not in, named "<filter>: <title>", that saves the move at once.
- **no-plans**: with no open plan, the page says so and links to Focus plans.
- **remember**: the page remembers the plan it shows with `rememberPlan` in `localStorage` ("Planner: the sprint menu's Plan a sprint link opens the plan you were last on").
- **layout**: as its wireframes ("Planner: give the Plan a sprint page a proper layout on the phone"): the Plan and Choose from menus fold into a summary, "<plan> · from "<search>"", once a search is chosen; each row is the title as plain text on one line with its size at the right, any other plan under it, then the move buttons; the list has the class `sprint-pick-list`.
- **shared-list** ("Copy sprint planning layout and method for working through a list or search results to select items then allow actions on selected tasks"): the filter buttons and the rows are `PickList`, which the selecting page uses too. The page passes `filters={FILTERS}`, the counts, the shown filter and `setFilter`, the rows of `pickRows` with `note` `in "<other plan>"` (null when there is none), `moves={MOVE_LABEL}`, `onMove={(taskId, to) => onPick(plan.id, taskId, to)}` and `onOpen`. The page looks and works as before.

## Out of scope
Writing Planner files other than through the actions.

## Exact code
Written against the current file; the runner applies it and runs the checks.

```
<<<<<<< SEARCH
import { FILTERS, pickCounts, pickRows, rememberPlan, searchOf, sizeLine, type PickFilter } from './sprintPick.ts'
=======
import { FILTERS, pickCounts, pickRows, rememberPlan, searchOf, sizeLine, type PickFilter } from './sprintPick.ts'
import { PickList } from './PickList.tsx'
>>>>>>> REPLACE
<<<<<<< SEARCH
  const rows = pickRows(data, plan.id, filter)
  const moves = (['in', 'out', 'undecided'] as PickFilter[]).filter((f) => f !== filter)
=======
  const rows = pickRows(data, plan.id, filter).map(({ task, otherPlan }) => ({ task, note: otherPlan === null ? null : 'in "' + otherPlan + '"' }))
>>>>>>> REPLACE
<<<<<<< SEARCH
      <div className="sprint-pick-filters" role="group" aria-label="Filter">
        {FILTERS.map(({ filter: f, label }) => (
          <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}>{label} {counts[f]}</button>
        ))}
      </div>
      {rows.length === 0 ? <p className="hint">{filter === 'undecided' ? 'Nothing left to decide.' : 'No tasks here.'}</p> : (
        <ul className="sprint-pick-list" aria-label={FILTERS.find((x) => x.filter === filter)?.label}>
          {rows.map(({ task, otherPlan }) => (
            <li key={task.id}>
              <div className="sprint-pick-row">
                <button type="button" className="sprint-pick-title" title={task.title} onClick={() => onOpen(task.id)}>{task.title}</button>
                {task.estimate !== undefined && <span className="sprint-pick-estimate" aria-label={'Size ' + task.estimate}>{task.estimate}</span>}
              </div>
              {otherPlan !== null && <p className="sprint-pick-other">in "{otherPlan}"</p>}
              <div className="sprint-pick-moves">
                {moves.map((to) => (
                  <button key={to} type="button" aria-label={MOVE_LABEL[to] + ': ' + task.title} onClick={() => onPick(plan.id, task.id, to)}>{MOVE_LABEL[to]}</button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
=======
      <PickList filters={FILTERS} counts={counts} filter={filter} onFilter={setFilter} rows={rows} moves={MOVE_LABEL}
        onMove={(taskId, to) => onPick(plan.id, taskId, to)} onOpen={onOpen} />
>>>>>>> REPLACE
```
