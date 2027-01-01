/** The Review tab of the Sprints page ("Planner: a sprint review page for a Focus plan"): what was done, with release
 * notes, what is left or carried over, and the finished sprints. */
import type { JSX } from 'react'
import type { PlannerData } from '../planner/types.ts'
import { sprintReview, type ReviewItem } from '../planner/sprintReview.ts'
import { ReleaseNoteForm } from './ReleaseNoteForm.tsx'
import { finishedSprints, sprintHash } from './sprints.ts'
import { routeHash } from '../shared/router.ts'
import { dayLabel, isValidDate } from '../shared/dates.ts'

type SaveNote = (taskId: string, note: string) => boolean

export interface SprintReviewProps {
  data: PlannerData
  planId: string
  /** Saves a task's release note; true when it was saved. */
  onReleaseNote: SaveNote
  /** Opens a finished sprint again. */
  onReopen: (planId: string) => void
}

const when = (d: string) => (isValidDate(d) ? dayLabel(d) : d)

function ReviewList({ labelId, items, sayNone, onReleaseNote }: { labelId: string; items: ReviewItem[]; sayNone: boolean; onReleaseNote: SaveNote }): JSX.Element {
  return (
    <ul className="review-tasks" aria-labelledby={labelId}>
      {items.map(({ task, listName, note }) => (
        <li key={task.id}>
          <a href={routeHash({ app: 'builder', view: 'list', id: task.listId, params: { task: task.id } })}>{task.title}</a>
          {listName !== '' && <span className="list">{' · ' + listName}</span>}
          {note !== '' ? <p className="note">{note}</p> : sayNone && <p className="note none">No release note.</p>}
          <ReleaseNoteForm taskId={task.id} title={task.title} note={note} onSave={onReleaseNote} />
        </li>
      ))}
    </ul>
  )
}

export function SprintReview({ data, planId, onReleaseNote, onReopen }: SprintReviewProps): JSX.Element | null {
  const review = sprintReview(data, planId)
  if (review === null) return null
  const { plan, done, left, recorded } = review
  const others = finishedSprints(data).filter((p) => p.id !== planId)
  const count = (n: number) => ' (' + String(n) + ')'
  const noneLeft = plan.finished ? 'Nothing carried over.' : 'Everything in this sprint is done.'
  return (
    <div className="sprint-review">
      <p className="totals">{when(plan.start) + ' to ' + when(plan.end) + (plan.finished ? ' · Finished' : '')}</p>
      {plan.finished && <p><button type="button" className="secondary" aria-label={'Reopen this sprint: ' + plan.name} onClick={() => { onReopen(plan.id) }}>Reopen this sprint</button></p>}
      <h2 id="review-done">{(plan.finished ? 'Done' : 'Done so far') + count(done.length)}</h2>
      {done.length > 0 ? <ReviewList labelId="review-done" items={done} sayNone onReleaseNote={onReleaseNote} /> : <p className="empty">No task in this sprint is done.</p>}
      <h2 id="review-left">{(plan.finished ? 'Carried over' : 'Still to do') + (recorded ? count(left.length) : '')}</h2>
      {left.length > 0 ? <ReviewList labelId="review-left" items={left} sayNone={false} onReleaseNote={onReleaseNote} />
        : recorded ? <p className="empty">{noneLeft}</p>
          : <p className="hint">This sprint was finished before Planner noted what carried over, so its unfinished tasks are not listed.</p>}
      {others.length > 0 && (
        <details className="finished-sprints">
          <summary>{plan.finished ? 'Other finished sprints' : 'Finished sprints'}</summary>
          <ul>{others.map((p) => <li key={p.id}><a href={sprintHash(p.id)}>{p.name}</a></li>)}</ul>
        </details>
      )}
    </div>
  )
}
