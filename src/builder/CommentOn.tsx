/** The comment button beside one line or point of a document, its box while it is typed, and the saved comment
 * ("Planner: build reviews open as a short, structured page"). */
import type { JSX } from 'react'

/** The comments on a document while it is reviewed. One box is open at a time. */
export interface Commenting {
  /** The saved comments, by line number. */
  saved: Record<number, string>
  /** Where the box is open: `line` or `point`, then the line number, such as `line:3`; null when none is. */
  editing: string | null
  draft: string
  onDraft: (text: string) => void
  onOpen: (place: string, line: number) => void
  onSave: () => void
  onCancel: () => void
}

export interface CommentOnProps {
  commenting: Commenting
  line: number
  /** `point` for a point to check, `line` for a line of the full text: both comment on the same line. */
  place: 'line' | 'point' | 'asked'
  /** What the comment is on, for screen readers, such as `line 3`. */
  name: string
}

export function CommentOn({ commenting: c, line, place, name }: CommentOnProps): JSX.Element {
  const here = place + ':' + line
  const said = (c.saved[line] ?? '').trim()
  if (c.editing === here) {
    return (
      <span className="review-comment-box">
        <textarea aria-label={'Your comment on ' + name} rows={2} value={c.draft} onChange={(e) => c.onDraft(e.target.value)} autoFocus />
        <button type="button" onClick={c.onSave}>Save comment</button>
        <button type="button" className="secondary" onClick={c.onCancel}>Cancel</button>
      </span>
    )
  }
  return (
    <>
      <button type="button" className="secondary review-comment-button" aria-label={(said === '' ? 'Comment on ' : 'Change your comment on ') + name} disabled={c.editing !== null} onClick={() => c.onOpen(here, line)}>{said === '' ? 'Comment' : 'Change'}</button>
      {said !== '' && <span className="review-comment">Your comment: {said}</span>}
    </>
  )
}
