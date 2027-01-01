/** The tasks with the Waiting for you field set, on App Builder's Waiting for you: plans to approve and builds to check,
 * each with Approve and Ask for changes. */
import { useState, type JSX } from 'react'
import type { PlannerData, Task, Waiting } from '../planner/types.ts'
import { WAITING } from '../planner/waiting.ts'
import { plainWaiting } from '../planner/plainWaiting.ts'

export interface PlainWaitingProps {
  data: PlannerData
  onOpen: (taskId: string) => void
  onApprove: (taskId: string) => boolean
  onAskForChanges: (taskId: string, what: string) => boolean
}

const HEADINGS: Record<Waiting, string> = { plan: 'Plans to approve', build: 'Builds to check' }

/** Only the kinds with something waiting show. */
export function PlainWaiting({ data, onOpen, onApprove, onAskForChanges }: PlainWaitingProps): JSX.Element {
  const groups = plainWaiting(data)
  return (
    <>
      {WAITING.filter(([kind]) => groups[kind].length > 0).map(([kind]) => (
        <section key={kind} aria-labelledby={'waiting-' + kind}>
          <h2 id={'waiting-' + kind}>{HEADINGS[kind]} ({groups[kind].length})</h2>
          <ul className="waiting-tasks">
            {groups[kind].map((t) => <WaitingRow key={t.id} task={t} list={data.lists.find((l) => l.id === t.listId)?.name ?? ''}
              onOpen={onOpen} onApprove={onApprove} onAskForChanges={onAskForChanges} />)}
          </ul>
        </section>
      ))}
    </>
  )
}

interface WaitingRowProps extends Omit<PlainWaitingProps, 'data'> {
  task: Task
  list: string
}

/** One waiting task: its title, which opens it, its list, and the two answers; Ask for changes first asks what should change. */
function WaitingRow({ task, list, onOpen, onApprove, onAskForChanges }: WaitingRowProps): JSX.Element {
  const [asking, setAsking] = useState(false)
  const [what, setWhat] = useState('')
  const box = 'waiting-what-' + task.id
  return (
    <li className="waiting-task">
      <button type="button" className="link" onClick={() => onOpen(task.id)}>{task.title}</button>
      {list !== '' && <span className="waiting-list">{list}</span>}
      {asking ? (
        <form className="waiting-ask" onSubmit={(e) => { e.preventDefault(); if (onAskForChanges(task.id, what)) { setAsking(false); setWhat('') } }}>
          <label htmlFor={box}>What should change: {task.title}</label>
          <textarea id={box} rows={2} value={what} onChange={(e) => setWhat(e.target.value)} />
          <button type="submit">Send back</button>
          <button type="button" className="secondary" onClick={() => setAsking(false)}>Cancel</button>
        </form>
      ) : (
        <span className="waiting-buttons">
          <button type="button" aria-label={'Approve: ' + task.title} onClick={() => onApprove(task.id)}>Approve</button>
          <button type="button" className="secondary" aria-label={'Ask for changes: ' + task.title} onClick={() => setAsking(true)}>Ask for changes</button>
        </span>
      )}
    </li>
  )
}
