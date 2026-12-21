# planner FocusView.tsx

**File:** `src/planner/FocusView.tsx`
**Tests:** `tests/planner-FocusView.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/focus.ts`, `src/planner/estimates.ts`, `src/planner/dates.ts`, `src/planner/TaskRow.tsx`, `src/shared/records.ts`, `src/planner/ClearDate.tsx`

## Purpose
The Focus plans page (a planning extra): every open plan with its goal and progress, a form to start a new plan,
and the plans already finished. Tasks join a plan from their details panel.

## Interface
```ts
import type { JSX } from 'react'
import type { DateString, PlannerData } from './types.ts'

export interface FocusViewProps {
  data: PlannerData
  today: DateString
  onAddPlan: (name: string, goal: string, start: DateString, end: DateString) => boolean
  onFinish: (planId: string) => void
  /** Saves new start and end dates for a plan; true when they were saved. The date form shows only when this is given. */
  onPlanDates?: (planId: string, start: DateString, end: DateString) => boolean
  onToggle: (taskId: string) => void
  onImportant: (taskId: string) => void
  onOpen: (taskId: string) => void
}

export function FocusView(props: FocusViewProps): JSX.Element
```

## Rules
- **heading**: a `<section aria-labelledby="view-title">` with `<h1 id="view-title">` reading `Focus plans` and a `<p>` reading `A Focus plan is a short burst of work: choose a goal and an end date, then add tasks to it from each task's details.`
- **open**: for each plan in `openPlans(data)` (from `focus.ts`), in that order, an `<article className="plan" aria-labelledby={'plan-' + plan.id}>` with `<h2 id={'plan-' + plan.id}>` showing the plan's name; then, when `plan.listId` is the id of a live list, a `<p>` reading `'List: ' + the list's name`; a `<p>` with its goal (only when not empty); a `<p>` reading `'Ends ' + formatDue(plan.end, today)`; a `<p>` reading `done + ' of ' + total + ' done'` (from `planProgress`); when `workTotal` (from `estimates.ts`) of the plan's live tasks that are not done is not empty, a `<p className="totals">` reading `'Work left: ' + that total`; a `<ul className="tasks">` of `TaskRow`s for the plan's live tasks (`focusId` is the plan's id), each with `listName` null and `selected` false; and a `type="button"` button `Finish this plan` with `aria-label={'Finish ' + plan.name}` that calls `onFinish(plan.id)`. When there are no open plans, a `<p className="empty">` reading `No Focus plan yet. Start one below.` instead.
- **picked-first**: the plan whose id is saved in `localStorage` under `planner-running-plan` (the one picked in the side panel's drop-down) comes first; the other open plans follow in `openPlans` order ("Changing focus plan drop down should display that focus plan"). The view keeps the saved id in state and follows the side panel's `planner-running-plan` event, exactly so:
  ```tsx
  const [firstId, setFirstId] = useState(() => localStorage.getItem('planner-running-plan'))
  useEffect(() => {
    const follow = () => { setFirstId(localStorage.getItem('planner-running-plan')) }
    window.addEventListener('planner-running-plan', follow)
    return () => { window.removeEventListener('planner-running-plan', follow) }
  }, [])
  const open = openPlans(data)
  const openPlansList = [...open.filter((p) => p.id === firstId), ...open.filter((p) => p.id !== firstId)]
  ```
  (`useState` and `useEffect` come from `react`.)
- **plan-dates** ("Allow focus plan dates to be edited"): only when `onPlanDates` is given, each open plan's `<article>` has, straight after the `'Ends ' + …` paragraph, a `<details className="plan-dates">` with `<summary>` reading `Change dates`, holding a `<form>` with a visible `<label htmlFor={'plan-start-' + plan.id}>` reading `New start` and `<input type="date" id={'plan-start-' + plan.id}>` starting at the plan's `start`, a visible `<label htmlFor={'plan-end-' + plan.id}>` reading `New end` and `<input type="date" id={'plan-end-' + plan.id}>` starting at its `end`, and `<button type="submit" aria-label={'Save dates: ' + plan.name}>` showing `Save dates`. Submitting calls `preventDefault()` and `onPlanDates(plan.id, start, end)`; when that returns true a `<p role="status">` reading `Dates saved.` shows in the form.
- **archived-hidden**: a plan's task list leaves out tasks in an archived list ("Allow lists to be grouped for example I may want to have a group called archive where I put this in so they're off the screen but I can restore them into an active group"): the view computes `const archived = archivedListIds(data)` once (from `views.ts`) and each plan's tasks are `data.tasks.filter(task => task.focusId === plan.id && !archived.has(task.listId))`.
- **new-plan**: `<h2>` reading `Start a Focus plan`, then a `<form>` with visible labels and inputs: `Name` (`id="plan-name"`, type text), `Goal` (`id="plan-goal"`, type text), `Start` (`id="plan-start"`, type date, starting at `today`), `End` (`id="plan-end"`, type date, starting at `addDays(today, 13)`); every field can be changed (each has its own state and `onChange`, and none is `readOnly`), and `<button type="submit">` reading `Start plan`. Submitting calls `preventDefault()` and `onAddPlan(name, goal, start, end)`; when that returns true, Name and Goal are emptied.
- **earlier**: when there are live finished plans, `<h2>` reading `Finished plans` and a `<ul>` with one `<li>` per plan reading `name + ': ' + done + ' of ' + total + ' done'`.
- **cancel-and-clear-dates** ("Are save changes buttons required or does close save anyway"): Changed dates can be put back with Cancel changes (a reset button), and every date box has a Clear button ("You should be able to clear dates and reminders on any date and reminder fields"). Make exactly these 9 edits to the current file and change nothing else in it. The edits that other rules name are already in the file.
  Replace exactly
  ```tsx
  const [savedDates, setSavedDates] = useState<Record<string, boolean>>({})
  ```
  with exactly
  ```tsx
  const [savedDates, setSavedDates] = useState<Record<string, boolean>>({})
  const [changedDates, setChangedDates] = useState<Record<string, boolean>>({})
  ```
  Then replace exactly
  ```tsx
                  <form onSubmit={(e) => {
                    e.preventDefault()
                    const formData
  ```
  with exactly
  ```tsx
                  <form onChange={(e) => {
                    const now = new FormData(e.currentTarget)
                    setChangedDates(prev => ({ ...prev, [plan.id]: now.get('start') !== plan.start || now.get('end') !== plan.end }))
                    setSavedDates(prev => ({ ...prev, [plan.id]: false }))
                  }} onReset={() => { setChangedDates(prev => ({ ...prev, [plan.id]: false })) }} onSubmit={(e) => {
                    e.preventDefault()
                    const formData
  ```
  Then replace exactly
  ```tsx
                      setSavedDates(prev => ({ ...prev, [plan.id]: true }))
  ```
  with exactly
  ```tsx
                      setSavedDates(prev => ({ ...prev, [plan.id]: true }))
                      setChangedDates(prev => ({ ...prev, [plan.id]: false }))
  ```
  Then replace exactly
  ```tsx
>Save dates</button>
  ```
  with exactly
  ```tsx
>Save dates</button>
                      {changedDates[plan.id] && (
                        <button type="reset" className="secondary" aria-label={`Cancel changes: ${plan.name}`}>Cancel changes</button>
                      )}
  ```
  Then replace exactly
  ```tsx
import { TaskRow } from './TaskRow.tsx'
  ```
  with exactly
  ```tsx
import { TaskRow } from './TaskRow.tsx'
import { ClearDate } from './ClearDate.tsx'
  ```
  Then replace exactly
  ```tsx
                      <input
                        type="date"
                        id={'plan-start-' + plan.id}
                        name="start"
                        defaultValue={plan.start}
                      />
  ```
  with exactly
  ```tsx
                      <span className="date-box">
                        <input
                          type="date"
                          id={'plan-start-' + plan.id}
                          name="start"
                          defaultValue={plan.start}
                        />
                        <ClearDate box={'plan-start-' + plan.id} what={'new start: ' + plan.name} />
                      </span>
  ```
  Then replace exactly
  ```tsx
                      <input
                        type="date"
                        id={'plan-end-' + plan.id}
                        name="end"
                        defaultValue={plan.end}
                      />
  ```
  with exactly
  ```tsx
                      <span className="date-box">
                        <input
                          type="date"
                          id={'plan-end-' + plan.id}
                          name="end"
                          defaultValue={plan.end}
                        />
                        <ClearDate box={'plan-end-' + plan.id} what={'new end: ' + plan.name} />
                      </span>
  ```
  Then replace exactly
  ```tsx
          <input
            id="plan-start"
            type="date"
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
  ```
  with exactly
  ```tsx
          <span className="date-box">
            <input
              id="plan-start"
              type="date"
              value={start}
              onChange={(e) => setStart(e.target.value)}
            />
            <ClearDate box="plan-start" what="start" />
          </span>
  ```
  Then replace exactly
  ```tsx
          <input
            id="plan-end"
            type="date"
            value={end}
            onChange={(e) => setEnd(e.target.value)}
          />
  ```
  with exactly
  ```tsx
          <span className="date-box">
            <input
              id="plan-end"
              type="date"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
            />
            <ClearDate box="plan-end" what="end" />
          </span>
  ```

- **plan-details** ("Allow edits of focus plans eg rename"): with `onPlanDetails`, each open plan has `<details className="plan-details">` with summary "Rename or change goal", before the date form: an input labelled "Plan name" (id `plan-name-<id>`, default the plan's name, maxLength 60), a textarea labelled "Plan goal" (id `plan-goal-<id>`, default its goal, maxLength 300), and a submit button "Save name and goal" with aria-label `Save name and goal: <name>`. When `onPlanDetails(id, name, goal)` returns true, a status "Name and goal saved." shows until the form changes. Without the prop, no such form.
- **reopen**: with `onReopen`, each finished plan's line ends with a secondary button "Reopen", aria-label `Reopen <name>`, calling `onReopen(id)`.

## Out of scope
Charts, editing a plan.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
  onPlanDates?: (planId: string, start: DateString, end: DateString) => boolean
  onToggle: (taskId: string) => void
=======
  onPlanDates?: (planId: string, start: DateString, end: DateString) => boolean
  /** Saves a plan's new name and goal; true when they were saved. The form shows only when this is given. */
  onPlanDetails?: (planId: string, name: string, goal: string) => boolean
  /** Opens a finished plan again. Its Reopen button shows only when this is given. */
  onReopen?: (planId: string) => void
  onToggle: (taskId: string) => void
>>>>>>> REPLACE
<<<<<<< SEARCH
  const { data, today, onAddPlan, onFinish, onPlanDates, onToggle, onImportant, onOpen } = props
=======
  const { data, today, onAddPlan, onFinish, onPlanDates, onPlanDetails, onReopen, onToggle, onImportant, onOpen } = props
>>>>>>> REPLACE
<<<<<<< SEARCH
  const [changedDates, setChangedDates] = useState<Record<string, boolean>>({})
  
=======
  const [changedDates, setChangedDates] = useState<Record<string, boolean>>({})
  const [savedDetails, setSavedDetails] = useState<Record<string, boolean>>({})
  
>>>>>>> REPLACE
<<<<<<< SEARCH
              
              {onPlanDates && (
=======
              
              {onPlanDetails && (
                <details className="plan-details">
                  <summary>Rename or change goal</summary>
                  <form onChange={() => { setSavedDetails(prev => ({ ...prev, [plan.id]: false })) }} onSubmit={(e) => {
                    e.preventDefault()
                    const formData = new FormData(e.currentTarget)
                    if (onPlanDetails(plan.id, formData.get('name') as string, formData.get('goal') as string)) {
                      setSavedDetails(prev => ({ ...prev, [plan.id]: true }))
                    }
                  }}>
                    <p>
                      <label htmlFor={'plan-name-' + plan.id}>Plan name</label>
                      <input id={'plan-name-' + plan.id} name="name" defaultValue={plan.name} maxLength={60} />
                    </p>
                    <p>
                      <label htmlFor={'plan-goal-' + plan.id}>Plan goal</label>
                      <textarea id={'plan-goal-' + plan.id} name="goal" defaultValue={plan.goal} maxLength={300} />
                    </p>
                    <p>
                      <button type="submit" aria-label={`Save name and goal: ${plan.name}`}>Save name and goal</button>
                    </p>
                    {savedDetails[plan.id] && (
                      <p role="status">Name and goal saved.</p>
                    )}
                  </form>
                </details>
              )}

              {onPlanDates && (
>>>>>>> REPLACE
<<<<<<< SEARCH
                    {plan.name}: {progress.done} of {progress.total} done
                  </li>
=======
                    {plan.name}: {progress.done} of {progress.total} done
                    {onReopen && (
                      <>
                        {' '}
                        <button type="button" className="secondary" aria-label={`Reopen ${plan.name}`} onClick={() => onReopen(plan.id)}>Reopen</button>
                      </>
                    )}
                  </li>
>>>>>>> REPLACE
```
