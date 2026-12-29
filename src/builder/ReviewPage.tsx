/** The review page: a document line by line with a comment button on each line, its choices with their defaults,
 * and the decision buttons, so every approval happens in Planner ("Planner: a review page with a comment on each line").
 * Cards open on their short summary ("Planner: the cards approval page leads with a short summary, with the full cards folded away"),
 * and a build review on its short parts ("Planner: build reviews open as a short, structured page"). */
import { useState, type JSX } from 'react'
import type { PlannerData } from '../planner/types.ts'
import type { Decision, DocumentType, LineComment, WorkDocument } from '../planner/workTypes.ts'
import { routeHash } from '../shared/router.ts'
import { documentChoices, lineComments, reviewDocument } from '../planner/reviewDocument.ts'
import { decisionOn, fingerprint } from '../planner/decisions.ts'
import { agentName } from '../planner/workText.ts'
import { CardsSummaryBox } from './CardsSummaryBox.tsx'
import { isBrief, documentName } from '../planner/briefSummary.ts'
import { BuildReviewBody } from './BuildReviewBody.tsx'
import type { Commenting } from './CommentOn.tsx'
import { DocumentText } from './DocumentText.tsx'

export interface ReviewPageProps {
  data: PlannerData
  taskId: string
  /** The document type to review; left out for the one waiting for Ben. */
  type?: string
  onDecide: (taskId: string, type: DocumentType, answer: Decision['answer'], comments: LineComment[]) => boolean
  /** Called after an answer is recorded. */
  onDone: () => void
}

/** The round and exact text on screen, so an answer is never given to text Ben has not seen. */
const shown = (doc: WorkDocument): string => doc.type + ':' + doc.round + ':' + fingerprint(doc.body)

const ANSWERED: Record<Decision['answer'], string> = { approve: 'approved', 'send back': 'sent back', drop: 'dropped' }

export function ReviewPage({ data, taskId, type, onDecide, onDone }: ReviewPageProps): JSX.Element {
  const [saved, setSaved] = useState<Record<number, string>>({})
  const [editing, setEditing] = useState<{ place: string; line: number } | null>(null)
  const [draft, setDraft] = useState('')
  const [other, setOther] = useState('')
  /** True once Send back was pressed with nothing said, which asks what should change. */
  const [asking, setAsking] = useState(false)
  const found = reviewDocument(data, taskId, type)
  const [seen, setSeen] = useState(() => (found === null ? '' : shown(found.doc)))
  if (found === null) {
    return <section className="review-page" aria-labelledby="view-title"><h1 id="view-title">Review</h1><p>There is no document to review for this task.</p></section>
  }
  const { task, doc } = found
  const choices = documentChoices(doc.body)
  const comments = lineComments(doc.body, saved, other)
  const before = decisionOn(task, doc)
  const typing = editing !== null
  // A new round or changed text came in while the page was open: Ben must look at it before answering, and the old comments go.
  const changed = seen !== '' && seen !== shown(doc)
  const close = () => { setEditing(null); setDraft('') }
  const showNew = () => { setSeen(shown(doc)); setSaved({}); setOther(''); setAsking(false); close() }
  const commenting: Commenting = {
    saved, editing: editing?.place ?? null, draft, onDraft: setDraft,
    onOpen: (place, line) => { setEditing({ place, line }); setDraft(saved[line] ?? '') },
    onSave: () => { if (editing !== null) setSaved({ ...saved, [editing.line]: draft }); close() },
    onCancel: close,
  }
  const answer = (a: Decision['answer']) => { if (onDecide(task.id, doc.type, a, comments)) onDone() }
  const sendBack = () => { if (comments.length === 0) setAsking(true); else answer('send back') }
  const text = <DocumentText body={doc.body} commenting={commenting} />
  return (
    <section className="review-page" aria-labelledby="view-title">
      <p><a href={routeHash({ app: 'builder', view: 'waiting' })}>Back to Waiting for you</a></p>
      <h1 id="view-title">Review: {task.title}</h1>
      <p className="subtitle">{documentName(doc)}, round {doc.round}, by {agentName(doc.by)}</p>
      {changed && <p role="alert">This document has changed since you opened it: a new round or new text has come in. <button type="button" onClick={showNew}>Show the new version</button></p>}
      {before !== undefined && <p role="status">You have {ANSWERED[before.answer]} this round. A new answer replaces it.</p>}
      {doc.type === 'build review' ? <BuildReviewBody key={shown(doc)} task={task} doc={doc} commenting={commenting} />
        : doc.type === 'cards' && !isBrief(doc.body) ? <CardsSummaryBox body={doc.body} locked={typing}>{text}</CardsSummaryBox> : text}
      {choices.length > 0 && <>
        <h2>Choices</h2>
        <ul className="review-choices">
          {choices.map((c) => <li key={c.line}>{c.question} <strong>{c.answer === '' ? 'No default named.' : 'If you say nothing: ' + c.answer}</strong></li>)}
        </ul>
      </>}
      {(asking || comments.length > 0) && (
        <section className="review-other">
          <label htmlFor="review-other">Anything else to change</label>
          <textarea id="review-other" rows={2} value={other} onChange={(e) => setOther(e.target.value)} autoFocus={asking} />
        </section>
      )}
      <div className="review-answer">
        <button type="button" className={comments.length === 0 ? undefined : 'secondary'} disabled={typing || changed} onClick={() => answer('approve')}>Approve</button>
        <button type="button" className={comments.length === 0 ? 'secondary' : undefined} disabled={typing || changed} onClick={sendBack}>{comments.length === 0 ? 'Send back' : 'Send back with ' + (comments.length === 1 ? '1 comment' : comments.length + ' comments')}</button>
        {typing ? <p>Save or cancel your comment to answer.</p> : asking && comments.length === 0 && <p role="alert">Say what should change, then press Send back.</p>}
      </div>
    </section>
  )
}
