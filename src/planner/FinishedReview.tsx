/** The review page for a task whose documents are in the finished work file: reads them, then shows the page as usual
 * ("Planner: keep finished work orders' documents outside the main Planner file"). */
import { useEffect, useState, type JSX } from 'react'
import type { TextStore } from '../shared/storage.ts'
import type { Task } from './types.ts'
import { live } from '../shared/records.ts'
import { FINISHED_FILE, hasMoved, withFinished } from './finishedWork.ts'
import { ReviewPage, type ReviewPageProps } from './ReviewPage.tsx'

const NOT_THERE = 'Its text is not in ' + FINISHED_FILE + ', the file beside your Planner file where finished work is kept.'

export function FinishedReview({ store, ...page }: ReviewPageProps & { store: TextStore }): JSX.Element {
  const { data } = page
  const task = live(data.tasks).find((t) => t.id === page.taskId)
  const moved = task !== undefined && hasMoved(task) ? task : null
  const [read, setRead] = useState<{ from: Task; task: Task | null; problem: string } | null>(null)
  useEffect(() => {
    if (moved === null) return
    let stopped = false
    withFinished(store, { ...data, tasks: [moved] }).then(
      ({ tasks: [full] }) => { if (!stopped) setRead(hasMoved(full) ? { from: moved, task: null, problem: NOT_THERE } : { from: moved, task: full, problem: '' }) },
      (e: unknown) => { if (!stopped) setRead({ from: moved, task: null, problem: e instanceof Error ? e.message : String(e) }) })
    return () => { stopped = true }
    // Only the task's own change needs its documents read again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store, moved])
  if (moved === null) return <ReviewPage {...page} />
  const mine = read?.from === moved ? read : null
  if (mine === null || mine.task === null) {
    return (
      <section className="review-page" aria-labelledby="view-title">
        <h1 id="view-title">Review: {moved.title}</h1>
        {mine === null ? <p role="status">Opening the document…</p> : <p role="alert">The document could not be opened. {mine.problem}</p>}
      </section>
    )
  }
  const full = mine.task
  return <ReviewPage {...page} data={{ ...data, tasks: data.tasks.map((t) => (t.id === full.id ? full : t)) }} />
}
