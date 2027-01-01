/** The work that stopped, on Waiting for you: why, what to do about it, and Try again
 * ("Build queue: when an agent uses up its tries at a build or fix, the task tells you and says what you can do"). */
import type { JSX } from 'react'
import type { Task } from '../planner/types.ts'

export interface StoppedWorkProps {
  items: { task: Task; why: string }[]
  onOpen: (taskId: string) => void
  onTryAgain: (taskId: string) => boolean
}

/** Shows only while something has stopped. */
export function StoppedWork({ items, onOpen, onTryAgain }: StoppedWorkProps): JSX.Element | null {
  if (items.length === 0) return null
  return (
    <section aria-labelledby="waiting-stopped">
      <h2 id="waiting-stopped">Stopped ({items.length})</h2>
      <p>No agent is left to carry on with these. Add anything that would help to the task's notes, then press Try again: every agent gets fresh tries.</p>
      <ul className="waiting-tasks">
        {items.map(({ task, why }) => (
          <li key={task.id} className="waiting-task work-waiting">
            <article aria-label={task.title}>
              <button type="button" className="link" onClick={() => onOpen(task.id)}>{task.title}</button>
              <p>{why}</p>
              <button type="button" aria-label={'Try again: ' + task.title} onClick={() => onTryAgain(task.id)}>Try again</button>
            </article>
          </li>
        ))}
      </ul>
    </section>
  )
}
