# planner RunningPlan.tsx

**File:** `src/planner/RunningPlan.tsx`
**Tests:** `tests/planner-RunningPlan.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/focus.ts`, `src/planner/dates.ts`, `src/shared/router.ts`, `src/shared/Icon.tsx`

## Purpose
The Focus plan box at the top of the menu ("Planner: the menu's Focus plan drop-down always shows, listing every open plan, upcoming ones too"; "There is no focus plan dropdown").

## Interface
```ts
export interface RunningPlanProps {
  data: PlannerData
  today: DateString
  /** Called when the plan's link is clicked or a plan is picked, so the phone drawer can close. */
  onPick?: () => void
}

export function RunningPlan(props: RunningPlanProps): JSX.Element | null
```

## Rules
- **running-plan**: shows with the extras on and at least one open plan. The plan shown is the one saved in `localStorage` under `planner-running-plan`, or else the first open plan, with its days left (or when it starts) and how many of its tasks are done.
- **always-picks**: the drop-down always shows, even for one plan, and lists every open plan; one that has not started reads like `Summer garden (starts 24 Dec)`.
- **pick-opens-plan**: choosing a plan saves it, sends the `planner-running-plan` window event, opens the Focus plans page and calls `onPick`.
- **none**: otherwise it returns `null`.

## Shape
The whole file, exactly:
```tsx
import { useState, type JSX } from 'react'
import { routeHash } from '../shared/router.ts'
import { openPlans, daysLeft, planProgress } from './focus.ts'
import { formatDue } from './dates.ts'
import type { DateString, FocusPlan, PlannerData } from './types.ts'
import { Icon } from '../shared/Icon.tsx'

export interface RunningPlanProps {
  data: PlannerData
  today: DateString
  /** Called when the plan's link is clicked or a plan is picked, so the phone drawer can close. */
  onPick?: () => void
}

/** When a plan that has not started begins, such as "starts 24 Dec"; '' once it has started. */
function starts(plan: FocusPlan, today: DateString): string {
  if (plan.start <= today) return ''
  return 'starts ' + formatDue(plan.start, '0001-01-01').split(' ').slice(0, 2).join(' ')
}

/** The Focus plan box at the top of the menu, or null when extras are off or no plan is open. */
export function RunningPlan(props: RunningPlanProps): JSX.Element | null {
  const [picked, setPicked] = useState(() => localStorage.getItem('planner-running-plan') ?? '')
  const plans = props.data.settings.extras ? openPlans(props.data) : []
  if (plans.length === 0) return null
  const plan = plans.find((p) => p.id === picked) ?? plans[0]

  const progress = planProgress(props.data, plan.id)
  const when = starts(plan, props.today) || daysLeft(plan, props.today)
  const facts = `${when.charAt(0).toUpperCase()}${when.slice(1)} · ${progress.done} of ${progress.total} tasks done`

  return (
    <div className="running-plan">
      <a className="plan-link" href={routeHash({ app: 'planner', view: 'focus' })} onClick={() => { props.onPick?.() }}>
        <Icon name="target" />
        <span className="name">{plan.name}</span>
        <span className="plan-facts">{facts}</span>
      </a>
      <label htmlFor="running-plan" className="sr-only">Focus plan to show</label>
      <select
        id="running-plan"
        value={plan.id}
        onChange={(e) => {
          setPicked(e.target.value)
          localStorage.setItem('planner-running-plan', e.target.value)
          window.dispatchEvent(new Event('planner-running-plan'))
          window.location.hash = routeHash({ app: 'planner', view: 'focus' })
          props.onPick?.()
        }}
      >
        {plans.map((p) => {
          const start = starts(p, props.today)
          return <option key={p.id} value={p.id}>{start === '' ? p.name : `${p.name} (${start})`}</option>
        })}
      </select>
    </div>
  )
}
```

## Out of scope
Saving (the page passes the actions in), and the styles (`styles-planner.css`).
