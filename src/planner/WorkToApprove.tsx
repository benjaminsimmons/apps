/** The work waiting for an answer on Waiting for you: one small box per task, with its short summary and Review, which
 * opens the page where it is answered ("Planner: build reviews open as a short, structured page"). */
import type { JSX } from 'react'
import type { WorkToDecide } from './workWaiting.ts'
import { routeHash } from '../shared/router.ts'
import { reviewParts } from './buildReview.ts'
import { cardsSummary, savedDataText } from './cardsSummary.ts'
import { Suggestion } from './BuildReviewBody.tsx'
import { InlineText } from './DocumentText.tsx'
import { agentName, DOCUMENT_NAMES } from './workText.ts'

export interface WorkToApproveProps {
  items: WorkToDecide[]
  onOpen: (taskId: string) => void
}

/** The section, with one box per task waiting, or `None.` */
export function WorkToApprove({ items, onOpen }: WorkToApproveProps): JSX.Element {
  return (
    <section aria-labelledby="waiting-work">
      <h2 id="waiting-work">Work to approve ({items.length})</h2>
      <p>Press Review to see each one and answer it. Approve accepts a build that is on the test site, and it joins Release to main; approving cards sends them on to be built. Send back returns it, with what should change, to be fixed.</p>
      {items.length === 0 ? <p className="empty">None.</p> : (
        <ul className="waiting-tasks">
          {items.map((item) => <WorkItem key={item.task.id} item={item} onOpen={onOpen} />)}
        </ul>
      )}
    </section>
  )
}

function WorkItem({ item: { task, doc }, onOpen }: { item: WorkToDecide; onOpen: (taskId: string) => void }): JSX.Element {
  const parts = doc.type === 'build review' ? reviewParts(doc.body) : null
  const cards = doc.type === 'cards' ? cardsSummary(doc.body) : null
  const summary = parts !== null ? parts.summary : cards !== null && cards.cards.length > 0
    ? (cards.cards.length === 1 ? '1 card' : cards.cards.length + ' cards') + ' to approve before the build. ' + savedDataText(cards) : ''
  return (
    <li className="waiting-task work-waiting">
      <article aria-label={task.title}>
        <button type="button" className="link" onClick={() => onOpen(task.id)}>{task.title}</button>
        <p className="waiting-list">{DOCUMENT_NAMES[doc.type]}, round {doc.round}, by {agentName(doc.by)}</p>
        {summary !== '' && <p><InlineText text={summary} /></p>}
        {parts !== null && <Suggestion suggests={parts.suggests} />}
        <a className="review-open" href={routeHash({ app: 'planner', view: 'review', id: task.id, params: { doc: doc.type } })} aria-label={'Review: ' + task.title}>Review</a>
      </article>
    </li>
  )
}
