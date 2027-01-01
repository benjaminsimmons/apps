/** The box at the top of the menu: one Focus plan in Planner, or the current sprint in App Builder. Press it to open the
 * plan, or drag a task onto it to add the task. */
import type { JSX, ReactNode } from 'react'
import { planProgress } from './planViews.ts'
import { planFacts } from './planWhen.ts'
import { useTaskDrop } from './useTaskDrop.ts'
import type { DateString, FocusPlan, PlannerData } from './types.ts'

export interface PlanBoxProps {
  /** What the box is, such as "Current sprint". */
  kind: string
  plan: FocusPlan
  data: PlannerData
  today: DateString
  /** Where the box goes when pressed. */
  href: string
  /** Called when the box is pressed, so the phone drawer can close. */
  onPick?: () => void
  /** A task dragged from a list and dropped on the box: its id and the plan's. */
  onDropTask?: (taskId: string, planId: string) => void
  /** Shown under the plan, such as a box to choose another. */
  children?: ReactNode
}

export function PlanBox({ kind, plan, data, today, href, onPick, onDropTask, children }: PlanBoxProps): JSX.Element {
  const drop = useTaskDrop(onDropTask === undefined ? undefined : (taskId) => { onDropTask(taskId, plan.id) })
  const progress = planProgress(data, plan.id)
  const width = progress.total === 0 ? 0 : Math.round((progress.done / progress.total) * 100)
  return (
    <div className={drop.over ? 'running-plan drop-target' : 'running-plan'} {...drop.props}>
      <a className="plan-link" href={href} onClick={() => { onPick?.() }}>
        <span className="plan-kind">{kind}</span>
        <span className="name">{plan.name}</span>
        <span className="plan-bar" aria-hidden="true"><span style={{ width: String(width) + '%' }} /></span>
        <span className="plan-facts">{planFacts(plan, progress, today)}</span>
      </a>
      {children}
    </div>
  )
}
