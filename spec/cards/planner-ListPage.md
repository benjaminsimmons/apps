# planner ListPage.tsx

**File:** `src/planner/ListPage.tsx`
**Tests:** `tests/planner-ListPage.test.tsx`, `tests/planner-ListPage-hideDone.test.tsx`, `tests/planner-ListPage-filtersFolded.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/actions.ts`, `src/shared/router.ts`, `src/planner/views.ts`, `src/planner/focus.ts`, `src/planner/layouts.ts`, `src/planner/taskSort.ts`, `src/planner/customFields.ts`, `src/planner/TaskView.tsx`, `src/planner/ListTools.tsx`, `src/planner/SelectTasks.tsx`, `src/planner/ListFilters.tsx`, `src/planner/FilterNote.tsx`, `src/planner/listFilter.ts`, `src/planner/listColours.ts`, `src/planner/listShow.ts`, `src/planner/SearchGrid.tsx`, `src/planner/rowFacts.ts`, `src/planner/listExport.ts`, `src/planner/transfer.ts`, `src/shared/shareFile.ts`, `src/planner/hideDone.ts`, `src/planner/HideDoneSwitch.tsx`

## Purpose
One list's page: its tasks, its options with its filters folded inside them, and the page for changing several of its tasks together.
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
- **sort-more** ("Increase sorting options on all list by various sort orders"): the Sort by choices are `listSorts(liveFields(data), settings.extras)`; a saved sort that is not among them (Priority or Focus plan with the extras off, a deleted field) counts as the user's own order. Tasks are sorted with the list's `sortReverse`, the live fields and the plans, and `onSort` saves both the sort and Reverse order.
- **sorted**: while the list has a `sort`, neither `onMove` nor `onOrder` is given, so its tasks cannot be dragged or moved. Otherwise they call `actions.move` and `actions.order`, and the move buttons show when the setting is on.
- **options**: `ListTools` is the page's `tools`, followed by the Showing line (see filter-note). Deleting the list goes to My Day once `actions.deleteList` returns true. `Select tasks` goes to the same list with `select: '1'`.
- **extras**: only with the planning extras on does the page offer areas and show each task's Focus plan name.
- **selecting**: when `selecting` is true the page is `SelectTasks`, with the tasks still to do that the list's filters show, the filters above them, today, the open plans with the extras on, `customFields={liveFields(data)}` ("Copy sprint planning layout and method for working through a list or search results to select items then allow actions on selected tasks", so Set field offers the custom fields), and `actions.editTasks` as `onChange`. When it is done it goes back to the list ("Combine filter, search and select to do bulk    Moves").
- **fresh-list**: `ListTools` and `SelectTasks` have the list's id as their `key`, so nothing typed or ticked follows you to another list.
- **row-priority** ("Set priority on list view"): with the planning extras on, `TaskView` gets `onPriority`, which saves `{ priority }` with `actions.save`; with them off it gets none.
- **filter-choices** ("Filters on a list should be filled with only options set on the list eg focus filter only includes docs plan entered on tasks on the list"): `ListFilters` gets `choices={filterChoices(all, open ?? [], filter, today)}` from the list's tasks, so it offers only what they have.
- **duplicate** ("Planner: duplicate a list"): `ListTools` gets `onDuplicate`, which calls `actions.duplicateList(list.id)` and, when it gives an id, goes to that list.
- **print** ("Planner: print a list"): `ListTools` gets `onPrint`, which calls `window.print()`.
- **colour** ("Planner: a colour theme for each list"): `ListTools` gets `onColour`, which calls `actions.listColour(list.id, c)`, and `TaskView` gets `colour={listColour(list)}`.
- **grid** ("Grid view should be available on all lists"): ListTools gets `onShow`, which calls `actions.listShow(list.id, show)`. When `listShow(list)` is `grid`, TaskView gets `grid`: a `SearchGrid` of the shown tasks still to do, with the list's `layoutId` and `onOpen`.
- **row-facts** ("In list view the fields displayed should match the chosen layout"): when `listLayout(data, list.id)` is not null, TaskView gets `rowFacts`: `(t) => rowFacts(data, t, list.layoutId, today)`; with no layout it gets none, so the rows look as before.
- **grid-edit** ("Grid view should allow in place editing of data"): the list's `SearchGrid` gets `onSave={actions.save}`.
- **task-layout** ("Work out how tasks layout can be stick eg does each task store its layout. Default is how list layout or option to show tasks layout."): each task's row facts come from `taskLayout(data, task)`: `rowFacts(data, task, layout.id, today)` when it has one, undefined when not.
- **export** ("Export a list to json to email its details"): `onExport` makes `listExport(data, list.id)` and, when there is one, calls `shareOrDownload(window, listFileName(list.name, today), exportJson(file), 'application/json', list.name)`.
- **hide-done** ("Lists filters and search should  should optionally hide completed or not include them including in count totals displayed"): the list's tasks page (`FilteredList`) calls `useHideDone(listPlace(list.id))`. While it is true, the tasks given to `useShown` are `withoutDone(all, true)`, so the filters, `filterChoices`, the `total` in "Showing N of M", `TaskView` and its Completed section all leave the done tasks out. Example: three tasks, one done, with Due date set to "Has a due date" matching one open task and the done one: "Showing 2 of 3 tasks." while showing, "Showing 1 of 2 tasks." while hiding. The page is not remade for each list, and the hook holds every place, so moving to another list shows that list's own choice.
- **hide-done-switch**: `useShown` takes an optional argument, `extra` (a `ReactNode`), and passes it to `ListFilters` as its `children`. The list's tasks page passes `<HideDoneSwitch hide={hideDone} onHide={setHideDone} />`, so the switch sits in the filters row. The page for ticking several tasks (`SelectList`) passes none, so it has no switch: it shows only tasks still to do anyway. Clear filters leaves the switch as it is.
- **hide-done-empty**: the empty text is checked in this order: while a filter is on, `No tasks match these filters.`; otherwise, while hiding and the list has a done task, `Nothing left to do. Completed tasks are hidden.`; otherwise `No tasks in this list yet.`

These rules are for "Filters should be included in the expandable and collapsible list option to save space on screen":
- **filters-folded**: on the list's tasks page (`FilteredList`) the filters row, with the Hide completed tasks switch in it, is the `children` of `ListTools`, so it shows first inside List options and folds away with it. `FilteredList` calls `useShown` with its last argument, `noteOutside`, set to `true`, so the row leaves out its own Showing line.
- **filter-note**: `useShown` also returns `note`. While `isFiltered(filter)` is true, `note` is `<FilterNote shown={tasks.length} total={all.length} onClear={() => setFilter(NO_FILTER)} />`; otherwise it is `null`. TaskView's `tools` is `<>{tools}{note}</>`, so the line shows straight after List options, outside it, and stays in sight while the options are closed. The page has exactly one Clear filters button. Clearing leaves Hide completed tasks as it is.
- **select-note**: the page for ticking several tasks (`SelectList`) calls `useShown` without `noteOutside`, so its filters stay above the tasks, not folded, with the Showing line at the end of their row as before.
- **folded-edits**: make exactly these 6 edits to the current file and change nothing else in it.
  Replace exactly
  ```tsx
import { ListFilters, useListFilter } from './ListFilters.tsx'
  ```
  with exactly
  ```tsx
import { ListFilters, useListFilter } from './ListFilters.tsx'
import { FilterNote } from './FilterNote.tsx'
  ```
  Then replace exactly
  ```tsx
function useShown(data: PlannerData, listId: string, all: Task[], today: DateString, extra?: ReactNode) {
  ```
  with exactly
  ```tsx
function useShown(data: PlannerData, listId: string, all: Task[], today: DateString, extra?: ReactNode, noteOutside = false) {
  ```
  Then replace exactly
  ```tsx
  const filters = <ListFilters filter={filter} onFilter={setFilter} plans={open} shown={tasks.length} total={all.length} choices={choices}>{extra}</ListFilters>
  return { tasks, open, filters, filtered: isFiltered(filter) }
  ```
  with exactly
  ```tsx
  const filters = <ListFilters filter={filter} onFilter={setFilter} plans={open} shown={tasks.length} total={all.length} choices={choices} noteOutside={noteOutside}>{extra}</ListFilters>
  const note = isFiltered(filter) ? <FilterNote shown={tasks.length} total={all.length} onClear={() => setFilter(NO_FILTER)} /> : null
  return { tasks, open, filters, note, filtered: isFiltered(filter) }
  ```
  Then replace exactly
  ```tsx
  const { tasks, filters, filtered } = useShown(data, list.id, withoutDone(all, hideDone), today, <HideDoneSwitch hide={hideDone} onHide={setHideDone} />)
  ```
  with exactly
  ```tsx
  const { tasks, filters, note, filtered } = useShown(data, list.id, withoutDone(all, hideDone), today, <HideDoneSwitch hide={hideDone} onHide={setHideDone} />, true)
  ```
  Then replace exactly
  ```tsx
'application/json', list.name) }} />
  ```
  with exactly
  ```tsx
'application/json', list.name) }}>
      {filters}
    </ListTools>
  ```
  Then replace exactly
  ```tsx
tools={<>{tools}{filters}</>}
  ```
  with exactly
  ```tsx
tools={<>{tools}{note}</>}
  ```

## Shape
```tsx
function useShown(data: PlannerData, listId: string, all: Task[], today: DateString, extra?: ReactNode, noteOutside = false) {
  // ...as now...
  const filters = <ListFilters filter={filter} onFilter={setFilter} plans={open} shown={tasks.length} total={all.length} choices={choices} noteOutside={noteOutside}>{extra}</ListFilters>
  const note = isFiltered(filter) ? <FilterNote shown={tasks.length} total={all.length} onClear={() => setFilter(NO_FILTER)} /> : null
  return { tasks, open, filters, note, filtered: isFiltered(filter) }
}

function FilteredList({ data, today, list, sorts, tasks: all, lists, selectedId, actions, go, onOpen }: FilteredListProps): JSX.Element {
  const [hideDone, setHideDone] = useHideDone(listPlace(list.id))
  const { tasks, filters, note, filtered } = useShown(data, list.id, withoutDone(all, hideDone), today, <HideDoneSwitch hide={hideDone} onHide={setHideDone} />, true)
  // ...emptyText as now...
  const tools = (
    <ListTools key={list.id} /* ...every prop as now... */>
      {filters}
    </ListTools>
  )
  // ...TaskView as now, with tools={<>{tools}{note}</>}...
}
```

## Out of scope
Finding the list from the address, and the open task's details: `PlannerApp.tsx` does both. Keeping the switch's choice: `HideDoneSwitch.tsx`. The Showing line's wording: `FilterNote.tsx`.
