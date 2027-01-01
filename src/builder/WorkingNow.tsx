/** What the build queue is working on, on Waiting for you: each task with its step, who has it and when its last step
 * finished ("App Builder: Waiting for you shows what is being worked on now"). */
import type { JSX } from 'react'
import type { UnderWay } from '../planner/workUnderWay.ts'

export interface WorkingNowProps {
  items: UnderWay[]
  /** Why no new work starts, or ''. */
  stopped: string
  onOpen: (taskId: string) => void
  onTakeOut: (taskId: string) => boolean
}

const when = (at: string): string =>
  new Date(at).toLocaleString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

const lastText = ({ last, startedAt }: UnderWay): string => {
  if (last !== undefined) return 'Last step: ' + last.text + ', ' + when(last.at) + '.'
  return (startedAt === undefined ? '' : 'Work started ' + when(startedAt) + '. ') + 'No step has finished yet.'
}

export function WorkingNow({ items, stopped, onOpen, onTakeOut }: WorkingNowProps): JSX.Element {
  return (
    <section aria-labelledby="waiting-working">
      <h2 id="waiting-working">Being worked on ({items.length})</h2>
      {stopped !== '' && <p>{stopped}</p>}
      {items.length === 0 ? <p className="empty">No work is under way. Press Start work on a task to begin.</p> : <>
        <p>Nothing for you to do here. The agents take one step at a time, so a task may be waiting its turn. To hold one back, take it out of the queue: a step already under way still finishes.</p>
        <ul className="waiting-tasks">
          {items.map((item) => (
            <li key={item.task.id} className="waiting-task work-waiting">
              <article aria-label={item.task.title}>
                <button type="button" className="link" onClick={() => onOpen(item.task.id)}>{item.task.title}</button>
                <p>Now: <strong>{item.now}</strong></p>
                <p className="waiting-list">{lastText(item)}</p>
                {item.held !== undefined && <p>{item.held}</p>}
                <button type="button" className="secondary" aria-label={'Take out of the queue: ' + item.task.title} onClick={() => onTakeOut(item.task.id)}>Take out of the queue</button>
              </article>
            </li>
          ))}
        </ul>
      </>}
    </section>
  )
}
