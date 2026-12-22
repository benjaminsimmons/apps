# planner StartWorkButtons.tsx

**File:** `src/planner/StartWorkButtons.tsx`
**Tests:** `tests/planner-StartWorkButtons.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/startWork.ts`

## Purpose
Start work buttons: one in Task details and one on each Focus plan. Each writes a work order to the person's own file, with who does each role from the Agents page, for the runner to pick up ("Planner: start work on a task or a Focus plan from Planner").

## Interface
```tsx
import type { JSX } from 'react'
import type { PlannerData, Task } from './types.ts'
export interface StartWorkButtonProps {
  task: Task
  onStart: (taskIds: string[]) => boolean
}
export function StartWorkButton({ task, onStart }: StartWorkButtonProps): JSX.Element | null
export interface PlanStartWorkProps {
  data: PlannerData
  planId: string
  planName: string
  onStart: (taskIds: string[]) => boolean
}
export function PlanStartWork({ data, planId, planName, onStart }: PlanStartWorkProps): JSX.Element | null
```

## Rules
- **task**: for a task `canStart` (from `./startWork.ts`) allows, a `<section className="start-work" aria-label="Start work">` with a line saying Start work writes a work order on this task, with who does each role from the Agents page, and that the runner picks it up; and a `Start work` button calling `onStart([task.id])`.
- **task-not-started**: when `onStart` returns false, a `role="status"` line `Planner could not start work on this task.`
- **task-started**: a task that cannot start gets nothing (`null`).
- **plan**: the ids are `planTasksToStart(data, planId)`; a `Start work on <n> tasks` button (`1 task` for one), labelled `Start work on <n> tasks: <planName>`, calls `onStart(ids)` and then shows a `role="status"` line `Work started on <n> tasks.`, or `Planner could not start work on this plan.` when it returned false. The line stays after the button goes.
- **plan-none**: with no task to start and nothing said yet, nothing (`null`).

## Out of scope
Hiding the buttons when coding with AI is off.

## Exact code
Tested in a scratch copy; the runner applies it.

```
/** Start work buttons: one in Task details and one on each Focus plan. Each writes a work order to the person's own file,
 * with who does each role from the Agents page, for the runner to pick up ("Planner: start work on a task or a Focus plan from Planner"). */
import { useState, type JSX } from 'react'
import type { PlannerData, Task } from './types.ts'
import { canStart, planTasksToStart } from './startWork.ts'

export interface StartWorkButtonProps {
  task: Task
  /** Starts work on the tasks named; true when it did. */
  onStart: (taskIds: string[]) => boolean
}

/** Start work in Task details, for an open task with no work order; nothing otherwise. */
export function StartWorkButton({ task, onStart }: StartWorkButtonProps): JSX.Element | null {
  const [failed, setFailed] = useState(false)
  if (!canStart(task)) return null
  return (
    <section className="start-work" aria-label="Start work">
      <p>Start work writes a work order on this task, with who does each role from the Agents page. The runner picks it up.</p>
      <button type="button" onClick={() => setFailed(!onStart([task.id]))}>Start work</button>
      {failed && <p role="status">Planner could not start work on this task.</p>}
    </section>
  )
}

export interface PlanStartWorkProps {
  data: PlannerData
  planId: string
  planName: string
  onStart: (taskIds: string[]) => boolean
}

const tasksText = (n: number): string => (n === 1 ? '1 task' : n + ' tasks')

/** Start work on a Focus plan, for each of its open tasks with no work order; nothing when there are none and none were started. */
export function PlanStartWork({ data, planId, planName, onStart }: PlanStartWorkProps): JSX.Element | null {
  const [said, setSaid] = useState('')
  const ids = planTasksToStart(data, planId).map((t) => t.id)
  if (ids.length === 0 && said === '') return null
  const start = () => setSaid(onStart(ids) ? 'Work started on ' + tasksText(ids.length) + '.' : 'Planner could not start work on this plan.')
  return (
    <div className="start-work">
      {ids.length > 0 && <button type="button" aria-label={'Start work on ' + tasksText(ids.length) + ': ' + planName} onClick={start}>Start work on {tasksText(ids.length)}</button>}
      {said !== '' && <p role="status">{said}</p>}
    </div>
  )
}
```
