/** In Planner's Task details, where App Builder has got to with the task, and the way there ("Planner: move the app
 * building screens into their own app that uses the same tasks file"). */
import type { JSX } from 'react'
import type { PlannerData, Task } from './types.ts'
import { routeHash } from '../shared/router.ts'
import { codingOn, isDevTask } from './codingSetting.ts'
import { stageText } from './onTestSite.ts'

/** Nothing with Coding with AI off, or on a task that has no work order and is not development work. */
export function WorkStatus({ task, data }: { task: Task; data: PlannerData }): JSX.Element | null {
  const now = stageText(task)
  if (!codingOn(data) || (now === null && !isDevTask(data, task))) return null
  return (
    <section className="work-status" aria-label="App Builder">
      <p>
        {now !== null && <>Work order: <strong>{now}</strong>. </>}
        <a href={routeHash({ app: 'builder', view: 'list', id: task.listId, params: { task: task.id } })}>Open in App Builder</a>
      </p>
    </section>
  )
}
