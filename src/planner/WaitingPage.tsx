import { useState, type JSX } from 'react'
import type { PlannerData, Task, Waiting } from './types.ts'
import { WAITING, waitingTasks } from './waiting.ts'
import type { Decision, DocumentType, LineComment } from './workTypes.ts'
import { workWaiting } from './workWaiting.ts'
import { WorkToApprove } from './WorkToApprove.tsx'
import { codingOn } from './codingSetting.ts'
import { mainRelease } from './mainRelease.ts'
import { MainReleaseSection } from './MainReleaseSection.tsx'
import { WaitingNoticeSetting } from './WaitingNoticeSetting.tsx'

export interface WaitingPageProps {
  data: PlannerData
  onOpen: (taskId: string) => void
  onApprove: (taskId: string) => boolean
  onAskForChanges: (taskId: string, what: string) => boolean
  /** Records Ben's answer on a task's document ("Planner: approve or send back from Waiting for Ben"). */
  onDecide: (taskId: string, type: DocumentType, answer: Decision['answer'], comments: LineComment[]) => boolean
  /** Approves releasing integration to main ("Build queue: work orders approved on the test site are queued for release to main, with one approval for the release"). */
  onApproveMainRelease: () => boolean
}

const HEADINGS: Record<Waiting, string> = { plan: 'Plans to approve', build: 'Builds to check' }

/** Every open task Claude is waiting for Ben to review, as plans to approve and builds to check, each with Approve and Ask for changes. */
export function WaitingPage({ data, onOpen, onApprove, onAskForChanges, onDecide, onApproveMainRelease }: WaitingPageProps): JSX.Element {
  // Work to approve shows only with Coding with AI on ("Planner: a setting that turns on coding with AI").
  const coding = codingOn(data)
  const work = coding ? workWaiting(data) : []
  // A task with a work order waiting shows once, under Work to approve, even if it still has the older waiting field.
  const inWork = new Set(work.map((w) => w.task.id))
  const all = waitingTasks(data)
  const groups: Record<Waiting, Task[]> = { plan: all.plan.filter((t) => !inWork.has(t.id)), build: all.build.filter((t) => !inWork.has(t.id)) }
  const total = groups.plan.length + groups.build.length + work.length
  return (
    <section className="waiting-page" aria-labelledby="view-title">
      <h1 id="view-title">Waiting for you</h1>
      <p className="subtitle">{total === 0 ? 'Nothing is waiting for you.' : total === 1 ? '1 task is waiting for you.' : total + ' tasks are waiting for you.'}</p>
      <WaitingNoticeSetting />
      {coding && <WorkToApprove items={work} onOpen={onOpen} onDecide={onDecide} />}
      {coding && <MainReleaseSection release={mainRelease(data)} onApprove={onApproveMainRelease} />}
      {WAITING.map(([kind]) => (
        <section key={kind} aria-labelledby={'waiting-' + kind}>
          <h2 id={'waiting-' + kind}>{HEADINGS[kind]} ({groups[kind].length})</h2>
          {groups[kind].length === 0 ? <p className="empty">None.</p> : (
            <ul className="waiting-tasks">
              {groups[kind].map((t) => <WaitingRow key={t.id} task={t} list={data.lists.find((l) => l.id === t.listId)?.name ?? ''}
                onOpen={onOpen} onApprove={onApprove} onAskForChanges={onAskForChanges} />)}
            </ul>
          )}
        </section>
      ))}
    </section>
  )
}

interface WaitingRowProps extends Omit<WaitingPageProps, 'data' | 'onDecide' | 'onApproveMainRelease'> {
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
