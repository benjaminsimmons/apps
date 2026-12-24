/** The work waiting for Ben on the Waiting for Ben page: for each task, the document to answer with its checks,
 * screenshots and walkthrough, and Approve or Send back ("Planner: approve or send back from Waiting for Ben"). */
import { useState, type JSX } from 'react'
import type { Task } from './types.ts'
import type { Decision, DocumentType, LineComment, WorkDocument } from './workTypes.ts'
import type { WorkToDecide } from './workWaiting.ts'
import { latestRound } from './decisions.ts'
import { routeHash } from '../shared/router.ts'
import { TaskScreenshots } from './TaskScreenshots.tsx'
import { CardsSummaryBox } from './CardsSummaryBox.tsx'
import { agentName, checkText, DOCUMENT_NAMES, documentLines } from './workText.ts'

export interface WorkToApproveProps {
  items: WorkToDecide[]
  onOpen: (taskId: string) => void
  onDecide: (taskId: string, type: DocumentType, answer: Decision['answer'], comments: LineComment[]) => boolean
}

/** The section, with one entry per task waiting, or `None.` */
export function WorkToApprove({ items, onOpen, onDecide }: WorkToApproveProps): JSX.Element {
  return (
    <section aria-labelledby="waiting-work">
      <h2 id="waiting-work">Work to approve ({items.length})</h2>
      <p>Approve accepts a build that is on the test site, and it joins Release to main; approving cards sends them on to be built. Send back returns it, with what should change, to be fixed.</p>
      {items.length === 0 ? <p className="empty">None.</p> : (
        <ul className="waiting-tasks">
          {items.map((item) => <WorkItem key={item.task.id} item={item} onOpen={onOpen} onDecide={onDecide} />)}
        </ul>
      )}
    </section>
  )
}

/** The latest walkthrough, unless it was sent before the latest passing build or fix: then it is from an earlier build.
 * The runner writes it after the build and before the review, so it is compared with the build, not the review. */
function currentWalkthrough(task: Task): WorkDocument | undefined {
  const last = latestRound(task, 'walkthrough')
  const built = (task.work?.steps ?? []).filter((s) => (s.role === 'build' || s.role === 'fix') && s.result === 'passed').map((s) => s.at).sort().at(-1)
  return last !== undefined && (built === undefined || last.submittedAt >= built) ? last : undefined
}

interface WorkItemProps extends Omit<WorkToApproveProps, 'items'> {
  item: WorkToDecide
}

/** One task: its title, which opens it, the document, and for a build its checks, screenshots and walkthrough, then the answers. */
function WorkItem({ item: { task, doc }, onOpen, onDecide }: WorkItemProps): JSX.Element {
  const [asking, setAsking] = useState(false)
  const [what, setWhat] = useState('')
  const box = 'work-what-' + task.id
  const build = doc.type === 'build review'
  const walkthrough = build ? currentWalkthrough(task) : undefined
  const checks = build ? task.work?.checks ?? [] : []
  // The build goes onto the test site for review ("Build queue: a work order waiting for review is built where Ben can open it").
  const onTest = checks.filter((c) => c.name === 'on the test site' && c.passed).at(-1)
  const testBuild = /test build (\d+)/.exec(onTest?.output ?? '')?.[1]
  // Cards open on their short summary ("Planner: the cards approval page leads with a short summary, with the full cards folded away").
  const text = <div className="work-document">{documentLines(doc.body).map((line, i) => <p key={i}>{line}</p>)}</div>
  const sendBack = () => onDecide(task.id, doc.type, 'send back', [{ line: 0, text: '', comment: what }])
  return (
    <li className="waiting-task work-waiting">
      <article aria-label={task.title}>
        <button type="button" className="link" onClick={() => onOpen(task.id)}>{task.title}</button>
        {build && <><h3>Checks</h3>{checks.length === 0 ? <p>No checks yet.</p> : <ul className="work-checks">{checks.map((c, i) => <li key={i}>{checkText(c)}</li>)}</ul>}</>}
        {build && <TaskScreenshots task={task} />}
        <h3>{DOCUMENT_NAMES[doc.type]}, round {doc.round}, by {agentName(doc.by)}</h3>
        {doc.type === 'cards' ? <CardsSummaryBox body={doc.body}>{text}</CardsSummaryBox> : text}
        {walkthrough !== undefined && <>
          <h3>Walkthrough: what to open, what to do, what you should see</h3>
          <ol className="work-walkthrough">{documentLines(walkthrough.body).map((line, i) => <li key={i}>{line}</li>)}</ol>
          {onTest === undefined ? <p>This build is not on the test site yet: the runner puts it there on its next pass.</p>
            : <p><a href="./" target="_blank" rel="noreferrer">{'Follow the walkthrough on the test site' + (testBuild === undefined ? '' : ' (test build ' + testBuild + ')')}</a></p>}
        </>}
        {asking ? (
          <form className="waiting-ask" onSubmit={(e) => { e.preventDefault(); if (sendBack()) { setAsking(false); setWhat('') } }}>
            <label htmlFor={box}>What should change: {task.title}</label>
            <textarea id={box} rows={2} value={what} onChange={(e) => setWhat(e.target.value)} />
            <button type="submit">Send back</button>
            <button type="button" className="secondary" onClick={() => setAsking(false)}>Cancel</button>
          </form>
        ) : (
          <span className="waiting-buttons">
            <button type="button" aria-label={'Approve: ' + task.title} onClick={() => onDecide(task.id, doc.type, 'approve', [])}>Approve</button>
            <button type="button" className="secondary" aria-label={'Send back: ' + task.title} onClick={() => setAsking(true)}>Send back</button>
            <a href={routeHash({ app: 'planner', view: 'review', id: task.id, params: { doc: doc.type } })} aria-label={'Review line by line: ' + task.title}>Review line by line</a>
          </span>
        )}
      </article>
    </li>
  )
}
