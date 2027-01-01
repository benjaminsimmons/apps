/** Planner's Focus plan box at the top of the menu, with a box to choose which plan it shows when more than one is open. */
import { useState, type JSX } from 'react'
import { routeHash } from '../shared/router.ts'
import { openPlans } from './planViews.ts'
import { planStarts } from './planWhen.ts'
import { PlanBox } from './PlanBox.tsx'
import type { DateString, PlannerData } from './types.ts'

export interface RunningPlanProps {
  data: PlannerData
  today: DateString
  /** Called when the plan's link is clicked or a plan is picked, so the phone drawer can close. */
  onPick?: () => void
  /** A task dragged from a list and dropped on the box: its id and the id of the plan shown. */
  onDropTask?: (taskId: string, planId: string) => void
}

const PLANS = routeHash({ app: 'planner', view: 'focus' })

/** The Focus plan box, or null when extras are off or no plan is open. */
export function RunningPlan({ data, today, onPick, onDropTask }: RunningPlanProps): JSX.Element | null {
  const [picked, setPicked] = useState(() => localStorage.getItem('planner-running-plan') ?? '')
  const plans = data.settings.extras ? openPlans(data) : []
  const plan = plans.find((p) => p.id === picked) ?? plans[0]
  if (plan === undefined) return null
  const choose = (id: string) => {
    setPicked(id)
    localStorage.setItem('planner-running-plan', id)
    window.dispatchEvent(new Event('planner-running-plan'))
    window.location.hash = PLANS
    onPick?.()
  }
  return (
    <PlanBox kind="Focus plan" plan={plan} data={data} today={today} href={PLANS} onPick={onPick} onDropTask={onDropTask}>
      {plans.length > 1 && <>
        <label htmlFor="running-plan" className="sr-only">Focus plan to show</label>
        <select id="running-plan" value={plan.id} onChange={(e) => { choose(e.target.value) }}>
          {plans.map((p) => {
            const starts = planStarts(p, today)
            return <option key={p.id} value={p.id}>{starts === '' ? p.name : p.name + ' (' + starts + ')'}</option>
          })}
        </select>
      </>}
    </PlanBox>
  )
}
