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
  /** A task dragged from a list and dropped on the box: its id and the id of the plan shown. */
  onDropTask?: (taskId: string, planId: string) => void
}

const TASK = 'application/x-planner-task'

/** When a plan that has not started begins, such as "starts 24 Dec"; '' once it has started. */
function starts(plan: FocusPlan, today: DateString): string {
  if (plan.start <= today) return ''
  return 'starts ' + formatDue(plan.start, '0001-01-01').split(' ').slice(0, 2).join(' ')
}

/** The Focus plan box at the top of the menu, or null when extras are off or no plan is open. */
export function RunningPlan(props: RunningPlanProps): JSX.Element | null {
  const [picked, setPicked] = useState(() => localStorage.getItem('planner-running-plan') ?? '')
  const [over, setOver] = useState(false)
  const plans = props.data.settings.extras ? openPlans(props.data) : []
  if (plans.length === 0) return null
  const plan = plans.find((p) => p.id === picked) ?? plans[0]

  const progress = planProgress(props.data, plan.id)
  const when = starts(plan, props.today) || daysLeft(plan, props.today)
  const facts = `${when.charAt(0).toUpperCase()}${when.slice(1)} · ${progress.done} of ${progress.total} tasks done`

  return (
    <div
      className={over ? 'running-plan drop-target' : 'running-plan'}
      onDragOver={(e) => {
        if (props.onDropTask === undefined) return
        const types = Array.from(e.dataTransfer.types)
        if (!types.includes(TASK)) return
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => { setOver(false) }}
      onDrop={(e) => {
        setOver(false)
        const types = Array.from(e.dataTransfer.types)
        if (!types.includes(TASK)) return
        if (props.onDropTask === undefined) return
        const taskId = e.dataTransfer.getData(TASK)
        if (taskId === '') return
        e.preventDefault()
        props.onDropTask(taskId, plan.id)
      }}
    >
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
