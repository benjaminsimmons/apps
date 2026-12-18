# planner RunningPlan.tsx

**File:** `src/planner/RunningPlan.tsx`
**Tests:** `tests/planner-RunningPlan.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/focus.ts`, `src/shared/router.ts`, `src/shared/Icon.tsx`

## Purpose
The running Focus plan at the top of the side panel, with its days left and progress, and a picker when
several run. Split out of `Sidebar.tsx` so each file stays small (the `apps-architecture` skill).

## Interface
```ts
import type { JSX } from 'react'
import type { DateString, PlannerData } from './types.ts'

export interface RunningPlanProps {
  data: PlannerData
  today: DateString
  /** Called when the plan's link is clicked, so the phone drawer can close. */
  onPick?: () => void
}

/** The running plan's box, or null when extras are off or no plan is running. */
export function RunningPlan(props: RunningPlanProps): JSX.Element | null
```

## Rules
- **running-plan**: only when `data.settings.extras` is true and `runningPlans(data, today)` (from `focus.ts`) is not empty, a `<div className="running-plan">` (#336 (Planner: the running Focus plan at the top of the side panel)). The plan shown is the running plan whose id is saved in `localStorage` under `planner-running-plan`, or else the first running plan. The div holds `<a className="plan-link" href={routeHash({ app: 'planner', view: 'focus' })}>` (clicking it calls `props.onPick()` when given) with `<Icon name="target" />`, `<span className="name">` with the plan's name and `<span className="plan-facts">` reading `daysLeft(plan, today) + ' · ' + done + ' of ' + total + ' tasks done'` (from `planProgress`). When more than one plan is running, the div then holds `<label htmlFor="running-plan" className="sr-only">` reading `Show running plan` and `<select id="running-plan">` with one `<option value={plan.id}>` per running plan showing its name, set to the plan shown; choosing one shows it and saves its id under `planner-running-plan`. Read the saved id once with `useState(() => localStorage.getItem('planner-running-plan'))`.
- **pick-opens-plan**: choosing a plan in the select also opens the Focus plans page with that plan at the top ("Changing focus plan drop down should display that focus plan"). The `onChange` handler is exactly:
  ```tsx
  onChange={(e) => {
    setPicked(e.target.value)
    localStorage.setItem('planner-running-plan', e.target.value)
    window.dispatchEvent(new Event('planner-running-plan'))
    window.location.hash = routeHash({ app: 'planner', view: 'focus' })
    props.onPick?.()
  }}
  ```
- **none**: otherwise it returns `null`.

## Shape
The imports are exactly:
```tsx
import { useState, type JSX } from 'react'
import { routeHash } from '../shared/router.ts'
import { runningPlans, daysLeft, planProgress } from './focus.ts'
import type { DateString, PlannerData } from './types.ts'
import { Icon } from '../shared/Icon.tsx'
```
The start of the component, exactly so (the hook comes before the early return, and the shown plan follows the picked state):
```tsx
const [picked, setPicked] = useState(() => localStorage.getItem('planner-running-plan') ?? '')
const running = props.data.settings.extras ? runningPlans(props.data, props.today) : []
if (running.length === 0) return null
const plan = running.find((p) => p.id === picked) ?? running[0]
```
The plan link's click handler takes no parameter: `onClick={() => { props.onPick?.() }}`. The picker's change handler is `(e) => { setPicked(e.target.value); localStorage.setItem('planner-running-plan', e.target.value) }`.

## Out of scope
The rest of the side panel (`Sidebar.tsx`); starting and finishing plans (`FocusView.tsx`).
