# planner SprintReviewView.tsx

**File:** `src/planner/SprintReviewView.tsx`
**Tests:** `tests/planner-SprintReviewView.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/sprintReview.ts`, `src/planner/ReleaseNoteForm.tsx`, `src/shared/router.ts`, `src/shared/dates.ts`

## Purpose
A Focus plan's sprint review page, ready to read out: what was done, with each task's release note, and what
carried over (for a plan not finished yet, what is not done). Opened at `#/planner/sprint-review/<plan id>`
("Planner: a sprint review page for a Focus plan").

## Interface
```ts
import type { JSX } from 'react'
import type { PlannerData } from './types.ts'

export interface SprintReviewViewProps {
  data: PlannerData
  /** The plan's id, from the web address. */
  planId: string
  /** Saves a task's release note; true when it was saved. The release note forms show only when this is given. */
  onReleaseNote?: (taskId: string, note: string) => boolean
}

export function SprintReviewView(props: SprintReviewViewProps): JSX.Element
```

## Rules
- **missing**: when `sprintReview(data, planId)` (from `./sprintReview.ts`) is null, the page is `<section aria-labelledby="view-title" className="sprint-review">` with `<h1 id="view-title">` reading `Sprint review`, `<p className="empty">` reading `This Focus plan no longer exists.`, and the back link.
- **heading**: otherwise the same `<section>` starts with `<h1 id="view-title">` reading `'Sprint review: ' + plan.name`; then, only when the goal is not `''`, a `<p>` reading `'Goal: ' + plan.goal`; then a `<p>` reading `when(plan.start) + ' to ' + when(plan.end) + ' · ' + (plan.finished ? 'Finished' : 'Still open')`, where `when(d)` is `dayLabel(d)` (from `../shared/dates.ts`) when `isValidDate(d)`, else `d` as it is. Example: `Mon 1 Mar to Sun 14 Mar · Finished`.
- **totals**: a `<p className="totals">` reading `done.length + ' done'`, followed, when `recorded` is true, by `', ' + left.length + ' carried over'` for a finished plan or `', ' + left.length + ' not done yet'` for one not finished. Examples: `2 done, 1 carried over`, `2 done, 1 not done yet`, and `2 done` when not recorded.
- **done-list**: `<h2 id="review-done">` reading `Done`; then, when `done` is not empty, a `<ul className="review-tasks" aria-labelledby="review-done">` with one `<li>` per item, in order: an `<a href={routeHash({ app: 'planner', view: 'list', id: task.listId, params: { task: task.id } })}>` showing the task's title; then, when `listName` is not `''`, `<span className="list">{' · ' + listName}</span>`; then `<p className="note">` with the note, or `<p className="note none">` reading `No release note.` when the note is `''`. When `done` is empty, `<p className="empty">` reading `No task in this plan is done.` instead.
- **left-list**: `<h2 id="review-left">` reading `Carried over` for a finished plan or `Not done yet` for one not finished; then, when `left` is not empty, a list made exactly as in done-list but with `aria-labelledby="review-left"` and the note paragraph only when the note is not `''` (never `No release note.`). When `left` is empty: when `recorded` is false, `<p className="hint">` reading `This plan was finished before Planner noted what carried over, so its unfinished tasks are not listed.`; otherwise `<p className="empty">` reading `Nothing carried over.` for a finished plan or `Everything in this plan is done.` for one not finished.
- **release-notes**: only when `onReleaseNote` is given, each `<li>` in both lists ends with `<ReleaseNoteForm taskId={task.id} title={task.title} note={note} onSave={onReleaseNote} />` (from `./ReleaseNoteForm.tsx`). Without it the page has no buttons, forms or text boxes.
- **back**: last in the section, `<p>` holding `<a href={routeHash({ app: 'planner', view: 'focus' })}>` reading `Back to Focus plans`.

## Shape
```tsx
const when = (d: string) => (isValidDate(d) ? dayLabel(d) : d)
```
The two lists are one function component in this file (not exported), used for both:
```tsx
function ReviewList({ labelId, items, sayNone, onReleaseNote }: { labelId: string; items: ReviewItem[]; sayNone: boolean; onReleaseNote?: (taskId: string, note: string) => boolean }): JSX.Element {
  return (
    <ul className="review-tasks" aria-labelledby={labelId}>
      {items.map(({ task, listName, note }) => (
        <li key={task.id}>
          <a href={routeHash({ app: 'planner', view: 'list', id: task.listId, params: { task: task.id } })}>{task.title}</a>
          {listName !== '' && <span className="list">{' · ' + listName}</span>}
          {note !== '' ? <p className="note">{note}</p> : sayNone && <p className="note none">No release note.</p>}
          {onReleaseNote !== undefined && <ReleaseNoteForm taskId={task.id} title={task.title} note={note} onSave={onReleaseNote} />}
        </li>
      ))}
    </ul>
  )
}
```
The page, top to bottom:
```tsx
<section aria-labelledby="view-title" className="sprint-review">
  <h1 id="view-title">{'Sprint review: ' + plan.name}</h1>
  {/* Goal paragraph, dates paragraph, p.totals */}
  <h2 id="review-done">Done</h2>
  {/* ReviewList with labelId "review-done" and sayNone true, or p.empty */}
  <h2 id="review-left">{plan.finished ? 'Carried over' : 'Not done yet'}</h2>
  {/* ReviewList with labelId "review-left" and sayNone false, or p.hint, or p.empty */}
  <p><a href={routeHash({ app: 'planner', view: 'focus' })}>Back to Focus plans</a></p>
</section>
```

## Out of scope
New styles, copying the review as text, charts, editing anything but release notes.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { JSX } from 'react'
import type { PlannerData } from './types.ts'
import { sprintReview, type ReviewItem } from './sprintReview.ts'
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
          <a href={routeHash({ app: 'planner', view: 'list', id: task.listId, params: { task: task.id } })}>{task.title}</a>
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
      <a href={routeHash({ app: 'planner', view: 'focus' })}>Back to Focus plans</a>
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
```
