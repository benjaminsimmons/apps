# planner PlannedPage.tsx

**File:** `src/planner/PlannedPage.tsx`
**Tests:** `tests/planner-PlannedPage.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/actions.ts`, `src/planner/views.ts`, `src/planner/taskSort.ts`, `src/planner/TaskView.tsx`, `src/planner/PlannedTools.tsx`

## Purpose
The Planned page: every task with a due date, with the Show and Group by boxes.

## Interface
```ts
export interface PlannedPageProps {
  data: PlannerData
  today: DateString
  /** The task whose details are open, or null. */
  selectedId: string | null
  actions: Actions
  onOpen: (taskId: string) => void
}

export function PlannedPage(props: PlannedPageProps): JSX.Element
```

## Rules
- **tasks**: a `TaskView` titled `Planned`, with the subtitle `Tasks with a due date, soonest first.`, each task showing its list's name. A task added there uses `actions.addTask('planned', null, …)`.
- **show**: the tasks are `showPlanned(plannedTasks(data), choice.show, today)`. The choice comes from `usePlannedChoice`, which keeps it in this browser.
- **group**: grouping by list or Focus plan gives `TaskView` its `groups`. With the planning extras off, a kept choice of Focus plan groups nothing.
- **empty**: the empty text is `Tasks with a due date appear here.`, or `No tasks here. Choose All planned to see the rest.` when Show is anything but All planned.

## Out of scope
The two boxes themselves (`PlannedTools.tsx`) and the sorting and grouping (`taskSort.ts`).

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { JSX } from 'react'
import type { DateString, PlannerData } from './types.ts'
import type { Actions } from './actions.ts'
import { liveLists, plannedTasks } from './views.ts'
import { groupTasks, showPlanned } from './taskSort.ts'
import { TaskView } from './TaskView.tsx'
import { PlannedTools, usePlannedChoice } from './PlannedTools.tsx'

export interface PlannedPageProps {
  data: PlannerData
  today: DateString
  /** The task whose details are open, or null. */
  selectedId: string | null
  actions: Actions
  onOpen: (taskId: string) => void
}

/** Every task with a due date, narrowed by Show and put under headings by Group by. */
export function PlannedPage({ data, today, selectedId, actions, onOpen }: PlannedPageProps): JSX.Element {
  const [choice, setChoice] = usePlannedChoice()
  const extras = data.settings.extras
  const lists = liveLists(data)
  const tasks = showPlanned(plannedTasks(data), choice.show, today)
  const groups = choice.by === 'none' || (choice.by === 'plan' && !extras) ? undefined : groupTasks(tasks, choice.by, lists, data.plans)
  return (
    <TaskView title="Planned" subtitle="Tasks with a due date, soonest first." tasks={tasks} lists={lists} showList={true} today={today}
      selectedId={selectedId} groups={groups} plans={extras ? data.plans : undefined}
      emptyText={choice.show === 'all' ? 'Tasks with a due date appear here.' : 'No tasks here. Choose All planned to see the rest.'}
      onAdd={(title, repeat) => actions.addTask('planned', null, title, repeat)}
      tools={<PlannedTools choice={choice} onChoice={setChoice} today={today} extras={extras} />}
      onToggle={(id) => { actions.toggle(id) }} onImportant={(id) => { actions.important(id) }} onOpen={onOpen} />
  )
}
```
