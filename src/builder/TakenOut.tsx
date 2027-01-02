/** The tasks taken out of the build queue, on Waiting for you, each with Start work to put it back
 * ("App Builder: take one task out of the build queue without stopping the rest"). */
import type { JSX } from 'react'
import type { Task } from '../planner/types.ts'

export interface TakenOutProps {
  tasks: Task[]
  onOpen: (taskId: string) => void
  onStart: (taskIds: string[]) => boolean
}

/** Shows only while a task is out of the queue. */
export function TakenOut({ tasks, onOpen, onStart }: TakenOutProps): JSX.Element | null {
  if (tasks.length === 0) return null
  return (
    <section aria-labelledby="waiting-taken-out">
      <h2 id="waiting-taken-out">Taken out of the queue ({tasks.length})</h2>
      <p>The agents leave these alone. Press Start work to put one back: it carries on from where it was.</p>
      <ul className="waiting-tasks">
        {tasks.map((task) => (
          <li key={task.id} className="waiting-task work-waiting">
            <article aria-label={task.title}>
              <button type="button" className="link" onClick={() => onOpen(task.id)}>{task.title}</button>
              <button type="button" aria-label={'Start work: ' + task.title} onClick={() => onStart([task.id])}>Start work</button>
            </article>
          </li>
        ))}
      </ul>
    </section>
  )
}
