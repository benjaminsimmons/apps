/** The review page for a task whose documents are in a file of their own: reads them, then shows the page as usual
 * ("Planner: keep finished work orders' documents outside the main Planner file"). */
import { useEffect, useState, type JSX } from 'react'
import type { TextStore } from '../shared/storage.ts'
import type { PlannerData, Task } from '../planner/types.ts'
import type { WorkDocument } from '../planner/workTypes.ts'
import { live } from '../shared/records.ts'
import { finishedFile, hasMoved, sources, withFinished } from '../planner/finishedWork.ts'
import { reviewDocument } from '../planner/reviewDocument.ts'
import { ReviewPage, type ReviewPageProps } from './ReviewPage.tsx'

const withTask = (data: PlannerData, task: Task): PlannerData => ({ ...data, tasks: data.tasks.map((t) => (t.id === task.id ? task : t)) })

export function FinishedReview({ store, ...page }: ReviewPageProps & { store: TextStore }): JSX.Element {
  const { data } = page
  const task = live(data.tasks).find((t) => t.id === page.taskId)
  const moved = task !== undefined && hasMoved(task) ? task : null
  // The documents as text, so another change to the task, or your own answer, never reads them again or closes a comment being typed.
  const wanted = moved === null ? '' : JSON.stringify([moved.id, moved.work?.documents])
  const [read, setRead] = useState<{ wanted: string; documents: WorkDocument[] } | null>(null)
  useEffect(() => {
    if (wanted === '') return
    let stopped = false
    const [id, documents] = JSON.parse(wanted) as [string, WorkDocument[]]
    const only = { tasks: [{ id, work: { documents } }] } as unknown as PlannerData
    void withFinished(store, only).then((full) => { if (!stopped) setRead({ wanted, documents: full.data.tasks[0].work?.documents ?? [] }) })
    return () => { stopped = true }
  }, [store, wanted])
  if (moved === null || moved.work === undefined) return <ReviewPage {...page} />
  const full = read?.wanted === wanted ? withTask(data, { ...moved, work: { ...moved.work, documents: read.documents } }) : null
  if (full === null || reviewDocument(full, page.taskId, page.type)?.doc.body === '') {
    return (
      <section className="review-page" aria-labelledby="view-title">
        <h1 id="view-title">Review: {moved.title}</h1>
        {full === null ? <p role="status">Opening the document…</p>
          : <p role="alert">The document could not be opened. App Builder looks for its text in {sources(moved).map(finishedFile).join(' and ')}, beside your Planner file. If you use Google Drive, check that you are connected, then open this page again. If you changed where your tasks are saved, that file may still be in the old place: copy it across.</p>}
      </section>
    )
  }
  return <ReviewPage {...page} data={full} />
}
