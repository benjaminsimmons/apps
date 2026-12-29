import { type JSX } from 'react'
import { routeHash } from '../shared/router.ts'
import type { PlannerData } from '../planner/types.ts'
import { sprintPlans } from '../planner/sprintPlanTasks.ts'
import { lastPlanId } from '../planner/sprintPick.ts'
import { useTaskDrop, TASK_TYPE } from '../planner/useTaskDrop.ts'
import type { FocusPlan, Task } from '../planner/types.ts'

export interface SprintPlansProps {
  data: PlannerData
  /** Puts the task into the plan. */
  onDropPlan: (taskId: string, planId: string) => void
  /** Takes the task off its plan. */
  onLeavePlan: (taskId: string) => void
  /** Called when a link is clicked, so the phone drawer can close. */
  onPick?: () => void
}

interface PlanBoxProps {
  plan: FocusPlan
  tasks: Task[]
  props: SprintPlansProps
}

function PlanBox({ plan, tasks, props }: PlanBoxProps): JSX.Element {
  const drop = useTaskDrop((id) => props.onDropPlan(id, plan.id))
  
  return (
    <details open className={drop.over ? 'sprint-plan drop-target' : 'sprint-plan'} aria-label={plan.name} {...drop.props}>
      <summary>
        <span className="name">{plan.name}</span>
        <span className="count">{tasks.length}</span>
      </summary>
      {tasks.length > 0 ? (
        <ul aria-label={'Tasks in ' + plan.name}>
          {tasks.map(task => (
            <li key={task.id} draggable onDragStart={(e) => {
              e.dataTransfer.effectAllowed = 'move'
              e.dataTransfer.setData('text/plain', task.id)
              e.dataTransfer.setData(TASK_TYPE, task.id)
            }}>
              <a 
                href={routeHash({ app: 'builder', view: 'list', id: task.listId, params: { task: task.id } })} 
                onClick={() => props.onPick?.()}
              >
                {task.title}
              </a>
              <button 
                type="button" 
                className="secondary" 
                aria-label={`Take "${task.title}" off ${plan.name}`}
                onClick={() => props.onLeavePlan(task.id)}
              >
                Take off
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="hint">Drag a task here to add it.</p>
      )}
    </details>
  )
}

export function SprintPlans(props: SprintPlansProps): JSX.Element {
  const plans = sprintPlans(props.data)
  
  // Call useTaskDrop for the drag-off box before any early return
  const dropOff = useTaskDrop(props.onLeavePlan)
  
  if (plans.length === 0) {
    return (
      <section className="sprint-plans" aria-label="Sprint planning">
        <p className="hint">No open Focus plans. Start one from <a href={routeHash({ app: 'builder', view: 'focus' })} onClick={() => props.onPick?.()}>Focus plans</a>.</p>
      </section>
    )
  }
  
  return (
    <section className="sprint-plans" aria-label="Sprint planning">
      <p><a href={routeHash({ app: 'builder', view: 'sprint-pick', id: lastPlanId(props.data, localStorage) ?? plans[0].plan.id })} onClick={() => props.onPick?.()}>Plan a sprint</a></p>
      {plans.map(sprintPlan => (
        <PlanBox 
          key={sprintPlan.plan.id} 
          plan={sprintPlan.plan} 
          tasks={sprintPlan.tasks} 
          props={props} 
        />
      ))}
      <p 
        className={dropOff.over ? 'sprint-off drop-target' : 'sprint-off'}
        {...dropOff.props}
      >
        Drop a task here to take it off its plan.
      </p>
    </section>
  )
}
