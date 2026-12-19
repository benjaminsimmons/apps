import { useState, type JSX } from 'react'
import { routeHash } from '../shared/router.ts'
import { runningPlans, daysLeft, planProgress } from './focus.ts'
import type { DateString, PlannerData } from './types.ts'
import { Icon } from '../shared/Icon.tsx'

export interface RunningPlanProps {
  data: PlannerData
  today: DateString
  /** Called when the plan's link is clicked, so the phone drawer can close. */
  onPick?: () => void
}

/** The running plan's box, or null when extras are off or no plan is running. */
export function RunningPlan(props: RunningPlanProps): JSX.Element | null {
  const [picked, setPicked] = useState(() => localStorage.getItem('planner-running-plan') ?? '')
  const running = props.data.settings.extras ? runningPlans(props.data, props.today) : []
  if (running.length === 0) return null
  const plan = running.find((p) => p.id === picked) ?? running[0]
  
  const progress = planProgress(props.data, plan.id)
  const facts = `${daysLeft(plan, props.today)} · ${progress.done} of ${progress.total} tasks done`
  
  return (
    <div className="running-plan">
      <a 
        className="plan-link" 
        href={routeHash({ app: 'planner', view: 'focus' })}
        onClick={() => { props.onPick?.() }}
      >
        <Icon name="target" />
        <span className="name">{plan.name}</span>
        <span className="plan-facts">{facts}</span>
      </a>
      
      {running.length > 1 && (
        <>
          <label htmlFor="running-plan" className="sr-only">Show running plan</label>
          <select 
            id="running-plan" 
            value={picked} 
            onChange={(e) => {
              setPicked(e.target.value)
              localStorage.setItem('planner-running-plan', e.target.value)
              window.dispatchEvent(new Event('planner-running-plan'))
              window.location.hash = routeHash({ app: 'planner', view: 'focus' })
              props.onPick?.()
            }}
          >
            {running.map(plan => (
              <option key={plan.id} value={plan.id}>{plan.name}</option>
            ))}
          </select>
        </>
      )}
    </div>
  )
}
