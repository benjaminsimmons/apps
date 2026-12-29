import type { JSX } from 'react'
import type { PlannerData } from '../planner/types.ts'
import { sprintReview, type ReviewItem } from '../planner/sprintReview.ts'
import { ReleaseNoteForm } from './ReleaseNoteForm.tsx'
import { routeHash } from '../shared/router.ts'
import { dayLabel, isValidDate } from '../shared/dates.ts'

export interface SprintReviewViewProps {
  data: PlannerData
  /** The plan's id, from the web address. */
  planId: string
  /** Saves a task's release note; true when it was saved. The release note forms show only when this is given. */
  onReleaseNote?: (taskId: string, note: string) => boolean
}

const when = (d: string) => (isValidDate(d) ? dayLabel(d) : d)

function ReviewList({ labelId, items, sayNone, onReleaseNote }: { labelId: string; items: ReviewItem[]; sayNone: boolean; onReleaseNote?: (taskId: string, note: string) => boolean }): JSX.Element {
  return (
    <ul className="review-tasks" aria-labelledby={labelId}>
      {items.map(({ task, listName, note }) => (
        <li key={task.id}>
          <a href={routeHash({ app: 'builder', view: 'list', id: task.listId, params: { task: task.id } })}>{task.title}</a>
          {listName !== '' && <span className="list">{' · ' + listName}</span>}
          {note !== '' ? <p className="note">{note}</p> : sayNone && <p className="note none">No release note.</p>}
          {onReleaseNote !== undefined && <ReleaseNoteForm taskId={task.id} title={task.title} note={note} onSave={onReleaseNote} />}
        </li>
      ))}
    </ul>
  )
}

/** A Focus plan's sprint review: what was done, with release notes, and what carried over. */
export function SprintReviewView(props: SprintReviewViewProps): JSX.Element {
  const review = sprintReview(props.data, props.planId)
  const back = (
    <p>
      <a href={routeHash({ app: 'builder', view: 'focus' })}>Back to Focus plans</a>
    </p>
  )
  if (review === null) {
    return (
      <section aria-labelledby="view-title" className="sprint-review">
        <h1 id="view-title">Sprint review</h1>
        <p className="empty">This Focus plan no longer exists.</p>
        {back}
      </section>
    )
  }
  const { plan, done, left, recorded } = review
  const leftTotal = recorded ? ', ' + String(left.length) + (plan.finished ? ' carried over' : ' not done yet') : ''
  let leftEmpty: JSX.Element
  if (!recorded) leftEmpty = <p className="hint">This plan was finished before Planner noted what carried over, so its unfinished tasks are not listed.</p>
  else leftEmpty = <p className="empty">{plan.finished ? 'Nothing carried over.' : 'Everything in this plan is done.'}</p>
  return (
    <section aria-labelledby="view-title" className="sprint-review">
      <h1 id="view-title">{'Sprint review: ' + plan.name}</h1>
      {plan.goal !== '' && <p>{'Goal: ' + plan.goal}</p>}
      <p>{when(plan.start) + ' to ' + when(plan.end) + ' · ' + (plan.finished ? 'Finished' : 'Still open')}</p>
      <p className="totals">{String(done.length) + ' done' + leftTotal}</p>
      <h2 id="review-done">Done</h2>
      {done.length > 0 ? (
        <ReviewList labelId="review-done" items={done} sayNone onReleaseNote={props.onReleaseNote} />
      ) : (
        <p className="empty">No task in this plan is done.</p>
      )}
      <h2 id="review-left">{plan.finished ? 'Carried over' : 'Not done yet'}</h2>
      {left.length > 0 ? <ReviewList labelId="review-left" items={left} sayNone={false} onReleaseNote={props.onReleaseNote} /> : leftEmpty}
      {back}
    </section>
  )
}
