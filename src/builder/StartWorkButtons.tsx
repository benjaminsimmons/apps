/** Start work buttons: one in Task details and one on each Focus plan. Each writes a work order to the person's own file,
 * with who does each role from the Agents page, for the runner to pick up ("Planner: start work on a task or a Focus plan from Planner"). */
import { useState, type JSX } from 'react'
import type { PlannerData, Task } from '../planner/types.ts'
import { canStart, planTasksToStart } from '../planner/startWork.ts'

export interface StartWorkButtonProps {
  task: Task
  /** The file, so a task outside the development areas shows no Start work. */
  data?: PlannerData
  /** Starts work on the tasks named; true when it did. */
  onStart: (taskIds: string[]) => boolean
}

/** Start work in Task details, for an open task with no work order; nothing otherwise. */
export function StartWorkButton({ task, data, onStart }: StartWorkButtonProps): JSX.Element | null {
  const [failed, setFailed] = useState(false)
  if (!canStart(task, data)) return null
  return (
    <section className="start-work" aria-label="Start work">
      <p>Start work writes a work order on this task, with who does each role from the Agents page. The runner picks it up.</p>
      <button type="button" onClick={() => setFailed(!onStart([task.id]))}>Start work</button>
      {failed && <p role="status">App Builder could not start work on this task.</p>}
    </section>
  )
}

export interface PlanStartWorkProps {
  data: PlannerData
  planId: string
  planName: string
  onStart: (taskIds: string[]) => boolean
}

const tasksText = (n: number): string => (n === 1 ? '1 task' : n + ' tasks')

/** Start work on a Focus plan, for each of its open tasks with no work order; nothing when there are none and none were started. */
export function PlanStartWork({ data, planId, planName, onStart }: PlanStartWorkProps): JSX.Element | null {
  const [said, setSaid] = useState('')
  const ids = planTasksToStart(data, planId).map((t) => t.id)
  if (ids.length === 0 && said === '') return null
  const start = () => setSaid(onStart(ids) ? 'Work started on ' + tasksText(ids.length) + '.' : 'App Builder could not start work on this plan.')
  return (
    <div className="start-work">
      {ids.length > 0 && <button type="button" aria-label={'Start work on ' + tasksText(ids.length) + ': ' + planName} onClick={start}>Start work on {tasksText(ids.length)}</button>}
      {said !== '' && <p role="status">{said}</p>}
    </div>
  )
}
