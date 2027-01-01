/** A build review on the review page: what was asked for when the last round was sent back, its summary and suggestion, what to try, what to check before answering, then the
 * checks, screenshots, what was built and the full text folded away ("Planner: build reviews open as a short, structured page"). */
import type { JSX } from 'react'
import type { Task } from '../planner/types.ts'
import type { WorkDocument } from '../planner/workTypes.ts'
import { checksText, currentWalkthrough, latestChecks, reviewParts, testBuild, tryIt } from '../planner/buildReview.ts'
import { taskImages } from '../planner/taskImages.ts'
import { TaskScreenshots } from '../planner/TaskScreenshots.tsx'
import { CommentOn, type Commenting } from './CommentOn.tsx'
import { DocumentText, InlineText } from './DocumentText.tsx'
import { AskedFor } from './AskedFor.tsx'
import { ReviewFold } from './ReviewFold.tsx'
import { useWide } from '../planner/useWide.ts'
import { siteUrl } from '../shared/appAddress.ts'

/** The reviewer's suggestion, in words and colour. */
export function Suggestion({ suggests }: { suggests: 'approve' | 'send back' | null }): JSX.Element | null {
  return suggests === null ? null : <p className="review-suggests" data-suggests={suggests}>Reviewer suggests: {suggests}</p>
}

export interface BuildReviewBodyProps {
  task: Task
  doc: WorkDocument
  commenting: Commenting
}

export function BuildReviewBody({ task, doc, commenting }: BuildReviewBodyProps): JSX.Element {
  const parts = reviewParts(doc.body)
  const walkthrough = currentWalkthrough(task)
  const steps = walkthrough === undefined ? null : tryIt(walkthrough.body)
  const checks = latestChecks(task)
  const images = taskImages(task).length
  const build = testBuild(task)
  const typing = commenting.editing !== null
  const full = <DocumentText body={doc.body} commenting={commenting} />
  const wide = useWide()
  const summary = (
    <section className="review-part" aria-labelledby="review-summary">
      <h2 id="review-summary">Summary</h2>
      {parts === null ? <p>This review has no short summary, so it shows in full.</p> : <><p><InlineText text={parts.summary} /></p><Suggestion suggests={parts.suggests} /></>}
    </section>
  )
  const asked = parts !== null && parts.asked.length > 0 && <AskedFor asked={parts.asked} commenting={commenting} />
  const trying = steps !== null && (
    <section className="review-part" aria-labelledby="review-try">
      <h2 id="review-try">Try it</h2>
      {steps.open.map((line, i) => <p key={i}><InlineText text={line} /></p>)}
      <ol>{steps.steps.map((line, i) => <li key={i}><InlineText text={line} /></li>)}</ol>
      {steps.see.length > 0 && <><h3>You should see</h3><ul>{steps.see.map((line, i) => <li key={i}><InlineText text={line} /></li>)}</ul></>}
      {steps.followed.map((line, i) => <p key={i}>{line}</p>)}
      {steps.shots !== undefined && <p><a href={steps.shots} target="_blank" rel="noreferrer">Open the screenshots in Google Drive</a></p>}
      {build === undefined ? <p>This build is not on the test site yet: the runner puts it there on its next pass.</p>
        : <p><a href={siteUrl()} target="_blank" rel="noreferrer">Open the test site (test build {build})</a></p>}
    </section>
  )
  const points = parts !== null && (
    <section className="review-part" aria-labelledby="review-points">
      <h2 id="review-points">Check before you answer</h2>
      {parts.points.length === 0 ? <p>Nothing needs a special look.</p> : (
        <ul className="review-points">
          {parts.points.map((p) => <li key={p.line}><div className="review-line"><span><InlineText text={p.text} /></span><CommentOn commenting={commenting} line={p.line} place="point" name={'“' + p.text + '”'} /></div></li>)}
        </ul>
      )}
    </section>
  )
  const shown = (
    <>
      <ReviewFold title={'Checks: ' + checksText(checks)} startOpen={wide || checks.some((c) => !c.passed)}>
        <ul className="review-checks">{checks.map((c) => <li key={c.name}><span>{c.name}</span> <span data-passed={c.passed}>{c.passed ? 'Passed' : 'Failed'}</span></li>)}</ul>
      </ReviewFold>
      {images > 0 && <ReviewFold title={'Screenshots (' + images + ')'}><TaskScreenshots task={task} /></ReviewFold>}
    </>
  )
  const text = (
    <>
      {parts !== null && parts.built.length > 0 && <ReviewFold title={'What was built (' + parts.built.length + ')'}><ul>{parts.built.map((line, i) => <li key={i}><InlineText text={line} /></li>)}</ul></ReviewFold>}
      {parts === null ? <section className="review-part" aria-labelledby="review-full"><h2 id="review-full">Full review</h2>{full}</section> : <ReviewFold title="Full review, line by line" locked={typing}>{full}</ReviewFold>}
    </>
  )
  // The parts are placed in reading order for each width, so the keyboard and screen readers follow what is seen.
  return wide
    ? <div className="review-columns"><div>{asked}{summary}{points}{text}</div><div>{trying}{shown}</div></div>
    : <>{asked}{summary}{trying}{points}{shown}{text}</>
}
