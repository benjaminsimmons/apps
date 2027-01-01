/** The Progress tab of the Sprints page: the sprint's tasks, those still to do first, with Start work on each or on all,
 * and Finish this sprint. */
import { useState, type JSX } from 'react'
import { live } from '../shared/records.ts'
import type { DateString, FocusPlan, PlannerData } from '../planner/types.ts'
import type { Actions } from '../planner/actions.ts'
import { codingOn } from '../planner/codingSetting.ts'
import { workTotal } from '../planner/estimates.ts'
import { canStart, planTasksToStart } from '../planner/startWork.ts'
import { TaskRow } from '../planner/TaskRow.tsx'
import { sprintHash } from './sprints.ts'

export interface SprintProgressProps {
  data: PlannerData
  plan: FocusPlan
  today: DateString
  actions: Pick<Actions, 'toggle' | 'important' | 'startWork'>
  onOpen: (taskId: string) => void
  onFinish: () => void
}

const tasksText = (n: number): string => (n === 1 ? '1 task' : String(n) + ' tasks')

export function SprintProgress({ data, plan, today, actions, onOpen, onFinish }: SprintProgressProps): JSX.Element {
  const [said, setSaid] = useState('')
  const tasks = live(data.tasks).filter((t) => t.focusId === plan.id)
  const open = tasks.filter((t) => !t.done)
  const coding = codingOn(data)
  const toStart = coding ? planTasksToStart(data, plan.id).map((t) => t.id) : []
  const workLeft = workTotal(open)
  const start = (ids: string[]) => { setSaid(actions.startWork(ids) ? 'Work started on ' + tasksText(ids.length) + '.' : 'App Builder could not start work.') }
  return (
    <>
      {tasks.length === 0 && <p className="empty">No tasks yet. Add some under <a href={sprintHash(plan.id, 'choose')}>Choose tasks</a>, or drag a task onto the sprint in the menu.</p>}
      {workLeft !== '' && <p className="totals">Work left: {workLeft}</p>}
      <ul className="tasks">
        {[...open, ...tasks.filter((t) => t.done)].map((task) => (
          <TaskRow key={task.id} task={task} listName={null} today={today} selected={false}
            onToggle={(id) => { actions.toggle(id) }} onImportant={(id) => { actions.important(id) }} onOpen={onOpen}
            action={coding && canStart(task, data)
              ? <button type="button" className="secondary" aria-label={'Start work: ' + task.title} onClick={() => { start([task.id]) }}>Start work</button> : undefined} />
        ))}
      </ul>
      {said !== '' && <p role="status">{said}</p>}
      <div className="sprint-actions">
        {toStart.length > 0 && <button type="button" aria-label={'Start work on all ' + tasksText(toStart.length) + ' that can start'} onClick={() => { start(toStart) }}>Start work on all</button>}
        <button type="button" className="secondary" aria-label={'Finish this sprint: ' + plan.name} onClick={onFinish}>Finish this sprint</button>
      </div>
      <p className="hint">Finishing the sprint takes its tasks still to do off it. They stay in their lists.</p>
    </>
  )
}
