# planner BuildReviewBody.tsx

**File:** `src/planner/BuildReviewBody.tsx`
**Tests:** `tests/planner-ReviewPage.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/workTypes.ts`, `src/planner/buildReview.ts`, `src/planner/taskImages.ts`, `src/planner/TaskScreenshots.tsx`, `src/planner/CommentOn.tsx`, `src/planner/DocumentText.tsx`, `src/planner/ReviewFold.tsx`, `src/planner/useWide.ts`

## Purpose
A build review on the review page: its summary and suggestion, what to try, what to check before answering, then the checks, screenshots, what was built and the full text folded away ("Planner: build reviews open as a short, structured page").

## Interface
```tsx
import type { JSX } from 'react'
import type { Task } from './types.ts'
import type { WorkDocument } from './workTypes.ts'
import type { Commenting } from './CommentOn.tsx'
export function Suggestion({ suggests }: { suggests: 'approve' | 'send back' | null }): JSX.Element | null
export interface BuildReviewBodyProps { task: Task; doc: WorkDocument; commenting: Commenting }
export function BuildReviewBody({ task, doc, commenting }: BuildReviewBodyProps): JSX.Element
```

## Rules
- **build**: in this order: Summary with `Reviewer suggests: …`; Try it, from the current walkthrough, with a link to the test site and its build number, or a line saying it is not there yet; Check before you answer, a `CommentOn` on each point (or `Nothing needs a special look.`); then folded: `Checks: n passed`, Screenshots when there are any, What was built, and the full review line by line.
- **wide**: with room for two columns, Summary, Check before you answer, What was built and the full review are on the left, Try it, Checks (open) and Screenshots on the right, in that order on the page too, so the keyboard follows what is seen.
- **failed**: Checks starts open when one failed.
- **older**: a review with no Summary says so, and its full text shows open, laid out.

## Out of scope
The answer buttons, which stay on the page.

## Exact code
Tested in a scratch copy; the runner applies it.

```
/** A build review on the review page: its summary and suggestion, what to try, what to check before answering, then the
 * checks, screenshots, what was built and the full text folded away ("Planner: build reviews open as a short, structured page"). */
import type { JSX } from 'react'
import type { Task } from './types.ts'
import type { WorkDocument } from './workTypes.ts'
import { checksText, currentWalkthrough, latestChecks, reviewParts, testBuild, tryIt } from './buildReview.ts'
import { taskImages } from './taskImages.ts'
import { TaskScreenshots } from './TaskScreenshots.tsx'
import { CommentOn, type Commenting } from './CommentOn.tsx'
import { DocumentText, InlineText } from './DocumentText.tsx'
import { ReviewFold } from './ReviewFold.tsx'
import { useWide } from './useWide.ts'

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
  const trying = steps !== null && (
    <section className="review-part" aria-labelledby="review-try">
      <h2 id="review-try">Try it</h2>
      {steps.open.map((line, i) => <p key={i}><InlineText text={line} /></p>)}
      <ol>{steps.steps.map((line, i) => <li key={i}><InlineText text={line} /></li>)}</ol>
      {steps.see.length > 0 && <><h3>You should see</h3><ul>{steps.see.map((line, i) => <li key={i}><InlineText text={line} /></li>)}</ul></>}
      {build === undefined ? <p>This build is not on the test site yet: the runner puts it there on its next pass.</p>
        : <p><a href="./" target="_blank" rel="noreferrer">Open the test site (test build {build})</a></p>}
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
    ? <div className="review-columns"><div>{summary}{points}{text}</div><div>{trying}{shown}</div></div>
    : <>{summary}{trying}{points}{shown}{text}</>
}
```
