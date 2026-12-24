/** The review page: a document line by line with a comment button on each line, its choices with their defaults,
 * and the decision buttons, so every approval happens in Planner ("Planner: a review page with a comment on each line").
 * Cards open on their short summary ("Planner: the cards approval page leads with a short summary, with the full cards folded away"). */
import { useState, type JSX } from 'react'
import type { PlannerData } from './types.ts'
import type { Decision, DocumentType, LineComment, WorkDocument } from './workTypes.ts'
import { documentChoices, lineComments, reviewDocument } from './reviewDocument.ts'
import { decisionOn, fingerprint } from './decisions.ts'
import { agentName, DOCUMENT_NAMES, documentLines } from './workText.ts'
import { CardsSummaryBox } from './CardsSummaryBox.tsx'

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
  const [editing, setEditing] = useState<number | null>(null)
  const [draft, setDraft] = useState('')
  const found = reviewDocument(data, taskId, type)
  const [seen, setSeen] = useState(() => (found === null ? '' : shown(found.doc)))
  if (found === null) {
    return <section className="review-page" aria-labelledby="view-title"><h1 id="view-title">Review</h1><p>There is no document to review for this task.</p></section>
  }
  const { task, doc } = found
  const lines = documentLines(doc.body)
  const choices = documentChoices(doc.body)
  const comments = lineComments(doc.body, saved)
  const before = decisionOn(task, doc)
  const typing = editing !== null
  // A new round or changed text came in while the page was open: Ben must look at it before answering, and the old comments go.
  const changed = seen !== '' && seen !== shown(doc)
  const showNew = () => { setSeen(shown(doc)); setSaved({}); setEditing(null); setDraft('') }
  const open = (n: number) => { setEditing(n); setDraft(saved[n] ?? '') }
  const save = () => { if (editing !== null) setSaved({ ...saved, [editing]: draft }); setEditing(null); setDraft('') }
  const answer = (a: Decision['answer']) => { if (onDecide(task.id, doc.type, a, comments)) onDone() }
  const list = (
    <ol className="review-lines" aria-label="The document, line by line">
      {lines.map((text, i) => {
        const n = i + 1
        return (
          <li key={n}>
            <span className="review-text">{text}</span>
            {editing === n ? (
              <span className="review-comment-box">
                <textarea aria-label={'Your comment on line ' + n} rows={2} value={draft} onChange={(e) => setDraft(e.target.value)} autoFocus />
                <button type="button" onClick={save}>Save comment</button>
                <button type="button" className="secondary" onClick={() => { setEditing(null); setDraft('') }}>Cancel</button>
              </span>
            ) : (
              <button type="button" className="secondary" aria-label={'Comment on line ' + n} disabled={typing} onClick={() => open(n)}>{(saved[n] ?? '').trim() === '' ? 'Comment' : 'Change comment'}</button>
            )}
            {editing !== n && (saved[n] ?? '').trim() !== '' && <p className="review-comment">Your comment: {saved[n].trim()}</p>}
          </li>
        )
      })}
    </ol>
  )
  return (
    <section className="review-page" aria-labelledby="view-title">
      <h1 id="view-title">Review: {task.title}</h1>
      <p className="subtitle">{DOCUMENT_NAMES[doc.type]}, round {doc.round}, by {agentName(doc.by)}</p>
      {changed && <p role="alert">This document has changed since you opened it: a new round or new text has come in. <button type="button" onClick={showNew}>Show the new version</button></p>}
      {before !== undefined && <p role="status">You have {ANSWERED[before.answer]} this round. A new answer replaces it.</p>}
      {doc.type === 'cards' ? <CardsSummaryBox body={doc.body} locked={typing}>{list}</CardsSummaryBox> : list}
      {choices.length > 0 && <>
        <h2>Choices</h2>
        <ul className="review-choices">
          {choices.map((c) => <li key={c.line}>{c.question} <strong>{c.answer === '' ? 'No default named.' : 'If you say nothing: ' + c.answer}</strong></li>)}
        </ul>
      </>}
      <p>{comments.length === 1 ? '1 comment.' : comments.length + ' comments.'} {typing ? 'Save or cancel your comment to answer.' : 'Send back needs at least one comment.'}</p>
      <span className="waiting-buttons">
        <button type="button" disabled={typing || changed} onClick={() => answer('approve')}>Approve</button>
        <button type="button" className="secondary" disabled={typing || changed || comments.length === 0} onClick={() => answer('send back')}>Send back</button>
      </span>
    </section>
  )
}
