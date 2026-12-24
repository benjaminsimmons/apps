# planner SprintPlans.tsx

**File:** `src/planner/SprintPlans.tsx`
**Tests:** `tests/planner-SprintPlans.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/sprintPlanTasks.ts`, `src/planner/useTaskDrop.ts`, `src/shared/router.ts`

## Purpose
The menu in sprint planning mode: each open Focus plan, which can be closed, with its tasks under it.
A task dragged from a list, a grid or search results onto a plan joins it; a plan's task dragged onto
the "take it off" box, or taken off with its button, leaves it ("Have a sprint planning mode").

## Interface
```ts
import type { JSX } from 'react'
import type { PlannerData } from './types.ts'

export interface SprintPlansProps {
  data: PlannerData
  /** Puts the task into the plan. */
  onDropPlan: (taskId: string, planId: string) => void
  /** Takes the task off its plan. */
  onLeavePlan: (taskId: string) => void
  /** Called when a link is clicked, so the phone drawer can close. */
  onPick?: () => void
}

export function SprintPlans(props: SprintPlansProps): JSX.Element
```

## Rules
- **plans-with-tasks**: the outer element is `<section className="sprint-plans" aria-label="Sprint planning">`. For each of `sprintPlans(props.data)` (from `./sprintPlanTasks.ts`) it draws a `PlanBox` (a function component in this file, so each plan can call `useTaskDrop`): `<details open className="sprint-plan">` (plus ` drop-target` while a task is over it) with `aria-label={plan.name}`, holding `<summary>` with `<span className="name">{plan.name}</span>` and `<span className="count">{tasks.length}</span>`.
- **tasks**: with tasks, a `<ul aria-label={'Tasks in ' + plan.name}>` of one `<li>` per task. Each `<li>` is `draggable` and its `onDragStart` sets `e.dataTransfer.effectAllowed = 'move'`, `setData('text/plain', task.id)` and `setData(TASK_TYPE, task.id)`. It holds `<a href={routeHash({ app: 'planner', view: 'list', id: task.listId, params: { task: task.id } })}>{task.title}</a>` (onClick calls `props.onPick?.()`) and `<button type="button" className="secondary" aria-label={'Take "' + task.title + '" off ' + plan.name}>Take off</button>`, which calls `props.onLeavePlan(task.id)`. With no tasks, `<p className="hint">Drag a task here to add it.</p>` in place of the list.
- **drop-joins**: each plan's `<details>` spreads `useTaskDrop((id) => props.onDropPlan(id, plan.id)).props`.
- **drag-off**: after the plans (only when there is at least one), `<p className="sprint-off">` (plus ` drop-target` while a task is over it) reads `Drop a task here to take it off its plan.` and spreads `useTaskDrop(props.onLeavePlan).props`.
- **no-plans**: with no open plan, the section holds `<p className="hint">No open Focus plans. Start one from <a href={routeHash({ app: 'planner', view: 'focus' })}>Focus plans</a>.</p>` (the link's onClick calls `props.onPick?.()`).
- **one-type** ("Have a sprint planning mode"): `TASK_TYPE` is imported from `./useTaskDrop.ts`, never written out again here; `className` is exactly `sprint-plan` or `sprint-plan drop-target` (and the same for `sprint-off`), with no stray spaces.
- **plan-link**: the menu starts with a Plan a sprint link to the first plan's page ("Sprint planning mode for iphone").
- **last-plan-link**: the Plan a sprint link opens `lastPlanId(data, localStorage)`, falling back to the first plan ("Planner: the sprint menu's Plan a sprint link opens the plan you were last on").

## Shape
Call `useTaskDrop` for the drag-off box at the top of `SprintPlans`, before any early return, so the
hooks run in the same order every time. `PlanBox` takes `{ plan, tasks, props }`, where `props` is the
`SprintPlansProps`.

## Out of scope
Reordering tasks within a plan; adding a task from the menu.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { sprintPlans } from './sprintPlanTasks.ts'
import { useTaskDrop, TASK_TYPE } from './useTaskDrop.ts'
=======
import { sprintPlans } from './sprintPlanTasks.ts'
import { lastPlanId } from './sprintPick.ts'
import { useTaskDrop, TASK_TYPE } from './useTaskDrop.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
      <p><a href={routeHash({ app: 'planner', view: 'sprint-pick', id: plans[0].plan.id })} onClick={() => props.onPick?.()}>Plan a sprint</a></p>
=======
      <p><a href={routeHash({ app: 'planner', view: 'sprint-pick', id: lastPlanId(props.data, localStorage) ?? plans[0].plan.id })} onClick={() => props.onPick?.()}>Plan a sprint</a></p>
>>>>>>> REPLACE
```
