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
- **remember**: the page remembers the plan it shows with `rememberPlan` in `localStorage` ("Planner: the sprint menu's Plan a sprint link opens the plan you were last on").
- **layout**: as its wireframes ("Planner: give the Plan a sprint page a proper layout on the phone"): the Plan and Choose from menus fold into a summary, "<plan> · from "<search>"", once a search is chosen; each row is the title as plain text on one line with its size at the right, any other plan under it, then the move buttons; the list has the class `sprint-pick-list`.

## Out of scope
Writing Planner files other than through the actions.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
  const searches = liveSearches(data)
  const counts = pickCounts(data, plan.id)
=======
  const searches = liveSearches(data)
  const chosenSearch = searches.find((x) => x.id === searchOf(data, plan.id))
  const counts = pickCounts(data, plan.id)
>>>>>>> REPLACE
<<<<<<< SEARCH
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
=======
      <details className="sprint-pick-source" open={chosenSearch === undefined}>
        <summary>{plan.name}{chosenSearch !== undefined && <span> · from "{chosenSearch.name}"</span>}</summary>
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
      </details>
>>>>>>> REPLACE
<<<<<<< SEARCH
        <ul aria-label={FILTERS.find((x) => x.filter === filter)?.label}>
=======
        <ul className="sprint-pick-list" aria-label={FILTERS.find((x) => x.filter === filter)?.label}>
>>>>>>> REPLACE
<<<<<<< SEARCH
              <button type="button" className="link" onClick={() => onOpen(task.id)}>{task.title}</button>
              {task.estimate !== undefined && <span className="size">{task.estimate}</span>}
              {otherPlan !== null && <span className="hint">in "{otherPlan}"</span>}
=======
              <div className="sprint-pick-row">
                <button type="button" className="sprint-pick-title" title={task.title} onClick={() => onOpen(task.id)}>{task.title}</button>
                {task.estimate !== undefined && <span className="sprint-pick-estimate" aria-label={'Size ' + task.estimate}>{task.estimate}</span>}
              </div>
              {otherPlan !== null && <p className="sprint-pick-other">in "{otherPlan}"</p>}
>>>>>>> REPLACE
<<<<<<< SEARCH
                  <button key={to} type="button" className="secondary" aria-label={MOVE_LABEL[to] + ': ' + task.title} onClick={() => onPick(plan.id, task.id, to)}>{MOVE_LABEL[to]}</button>
=======
                  <button key={to} type="button" aria-label={MOVE_LABEL[to] + ': ' + task.title} onClick={() => onPick(plan.id, task.id, to)}>{MOVE_LABEL[to]}</button>
>>>>>>> REPLACE
```
