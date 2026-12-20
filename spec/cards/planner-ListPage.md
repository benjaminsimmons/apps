# planner ListPage.tsx

**File:** `src/planner/ListPage.tsx`
**Tests:** `tests/planner-ListPage.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/actions.ts`, `src/shared/router.ts`, `src/planner/views.ts`, `src/planner/focus.ts`, `src/planner/layouts.ts`, `src/planner/taskSort.ts`, `src/planner/TaskView.tsx`, `src/planner/ListTools.tsx`, `src/planner/SelectTasks.tsx`

## Purpose
One list's page: its tasks, its options, and the page for changing several of its tasks together.
`PlannerApp.tsx` shows it for the address `#/planner/list/<id>`.

## Interface
```ts
export interface ListPageProps {
  data: PlannerData
  today: DateString
  listId: string | null
  /** True on the page for ticking several of the list's tasks. */
  selecting: boolean
  /** The task whose details are open, or null. */
  selectedId: string | null
  actions: Actions
  go: (hash: string) => void
  onOpen: (taskId: string) => void
}

export function ListPage(props: ListPageProps): JSX.Element
```

## Rules
- **missing-list**: when `listId` is not a live list, `<h1 id="view-title">` reads `List not found` and a `<p>` reads `This list no longer exists.`
- **tasks**: a `TaskView` titled with the list's name, with no subtitle, the list's tasks in the order its `sort` gives, and the empty text `No tasks in this list yet.` A task added there goes in this list.
- **sorted**: while the list has a `sort`, neither `onMove` nor `onOrder` is given, so its tasks cannot be dragged or moved. Otherwise they call `actions.move` and `actions.order`, and the move buttons show when the setting is on.
- **options**: `ListTools` is the page's `tools`. Deleting the list goes to My Day once `actions.deleteList` returns true. `Select tasks` goes to the same list with `select: '1'`.
- **extras**: only with the planning extras on does the page offer areas and show each task's Focus plan name.
- **selecting**: when `selecting` is true the page is `SelectTasks`, with the tasks still to do. When it is done it goes back to the list.
- **fresh-list**: `ListTools` and `SelectTasks` have the list's id as their `key`, so nothing typed or ticked follows you to another list.

## Out of scope
Finding the list from the address, and the open task's details: `PlannerApp.tsx` does both.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { JSX } from 'react'
import type { DateString, PlannerData } from './types.ts'
import type { Actions } from './actions.ts'
import { routeHash } from '../shared/router.ts'
import { listTasks, liveLists } from './views.ts'
import { liveAreas } from './focus.ts'
import { layouts } from './layouts.ts'
import { sortTasks } from './taskSort.ts'
import { TaskView } from './TaskView.tsx'
import { ListTools } from './ListTools.tsx'
import { SelectTasks } from './SelectTasks.tsx'

export interface ListPageProps {
  data: PlannerData
  today: DateString
  listId: string | null
  /** True on the page for ticking several of the list's tasks. */
  selecting: boolean
  /** The task whose details are open, or null. */
  selectedId: string | null
  actions: Actions
  go: (hash: string) => void
  onOpen: (taskId: string) => void
}

/** One list: its tasks, its options, and the page for changing several tasks together. */
export function ListPage({ data, today, listId, selecting, selectedId, actions, go, onOpen }: ListPageProps): JSX.Element {
  const lists = liveLists(data)
  const list = lists.find((l) => l.id === listId)
  if (list === undefined) return <section aria-labelledby="view-title"><h1 id="view-title">List not found</h1><p>This list no longer exists.</p></section>

  const tasks = sortTasks(listTasks(data, list.id), list.sort)
  const { extras, moveButtons } = data.settings
  if (selecting) return (
    <SelectTasks key={list.id} list={list} tasks={tasks.filter((t) => !t.done)} lists={lists}
      onComplete={actions.completeTasks} onMove={actions.moveTasks} onDelete={actions.deleteTasks}
      onDone={() => go(routeHash({ app: 'planner', view: 'list', id: list.id }))} />
  )
  const tools = (
    <ListTools key={list.id} list={{ ...list, layoutId: list.layoutId ?? undefined }} onRename={(n) => actions.renameList(list.id, n)}
      onDelete={() => { if (actions.deleteList(list.id)) go(routeHash({ app: 'planner', view: 'my-day' })) }}
      layouts={layouts(data)} onLayout={(id) => { actions.setListLayout(list.id, id) }}
      areas={extras ? liveAreas(data) : undefined} onArea={(a) => { actions.listArea(list.id, a) }}
      onSort={(s) => { actions.listSort(list.id, s) }}
      onSelect={() => go(routeHash({ app: 'planner', view: 'list', id: list.id, params: { select: '1' } }))} />
  )
  return (
    <TaskView title={list.name} subtitle="" tasks={tasks} lists={lists} showList={false} today={today} selectedId={selectedId}
      emptyText="No tasks in this list yet." onAdd={(title, repeat) => actions.addTask('list', list.id, title, repeat)} tools={tools}
      onMove={list.sort ? undefined : (id, direction) => { actions.move(id, direction) }}
      onOrder={list.sort ? undefined : (ids) => { actions.order(list.id, ids) }}
      moveButtons={moveButtons === true} plans={extras ? data.plans : undefined}
      onToggle={(id) => { actions.toggle(id) }} onImportant={(id) => { actions.important(id) }} onOpen={onOpen} />
  )
}
```
