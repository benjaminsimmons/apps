/** What the person asked for when they sent the build back, each marked done or not, at the top of the next round's review
 * ("Build queue: after a build is sent back, the new review and steps to try cover what was changed"). */
import type { JSX } from 'react'
import type { AskedLine } from '../planner/buildReview.ts'
import { CommentOn, type Commenting } from './CommentOn.tsx'
import { InlineText } from './DocumentText.tsx'

export function AskedFor({ asked, commenting }: { asked: AskedLine[]; commenting: Commenting }): JSX.Element {
  return (
    <section className="review-part" aria-labelledby="review-asked">
      <h2 id="review-asked">What you asked for</h2>
      <ul className="review-points">
        {asked.map((a) => (
          <li key={a.line}><div className="review-line">
            <span><strong className="review-answer" data-done={a.done}>{a.done ? 'Done' : 'Not done'}</strong> <InlineText text={a.text} /></span>
            <CommentOn commenting={commenting} line={a.line} place="asked" name={'“' + a.text + '”'} />
          </div></li>
        ))}
      </ul>
    </section>
  )
}
