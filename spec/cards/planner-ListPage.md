# planner ListPage.tsx

**File:** `src/planner/ListPage.tsx`
**Tests:** `tests/planner-ListPage.test.tsx`, `tests/planner-ListPage-hideDone.test.tsx`, `tests/planner-ListPage-search.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/actions.ts`, `src/shared/router.ts`, `src/planner/views.ts`, `src/planner/focus.ts`, `src/planner/layouts.ts`, `src/planner/taskSort.ts`, `src/planner/customFields.ts`, `src/planner/TaskView.tsx`, `src/planner/ListTools.tsx`, `src/planner/SelectTasks.tsx`, `src/planner/ListFilters.tsx`, `src/planner/listFilter.ts`, `src/planner/listColours.ts`, `src/planner/listShow.ts`, `src/planner/SearchGrid.tsx`, `src/planner/rowFacts.ts`, `src/planner/listExport.ts`, `src/planner/transfer.ts`, `src/shared/shareFile.ts`, `src/planner/hideDone.ts`, `src/planner/HideDoneSwitch.tsx`, `src/planner/searchStart.ts`

## Purpose
One list's page: its tasks, its options, its search and filters, and the page for changing several of its tasks together.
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
- **options**: `ListTools` is the page's `tools`. Deleting the list goes to My Day once `actions.deleteList` returns true. `Select tasks` goes to the same list with `select: '1'`.
- **extras**: only with the planning extras on does the page offer areas and show each task's Focus plan name.
- **selecting**: when `selecting` is true the page is `SelectTasks`, with the tasks still to do that the list's filters and search show, the filters above them, today, the open plans with the extras on, `customFields={liveFields(data)}` ("Copy sprint planning layout and method for working through a list or search results to select items then allow actions on selected tasks", so Set field offers the custom fields), and `actions.editTasks` as `onChange`. When it is done it goes back to the list ("Combine filter, search and select to do bulk    Moves").
- **fresh-list**: `ListTools` and `SelectTasks` have the list's id as their `key`, so nothing typed or ticked follows you to another list.

- **row-priority** ("Set priority on list view"): with the planning extras on, `TaskView` gets `onPriority`, which saves `{ priority }` with `actions.save`; with them off it gets none.
- **filter-choices** ("Filters on a list should be filled with only options set on the list eg focus filter only includes docs plan entered on tasks on the list"): `ListFilters` gets `choices={filterChoices(all, open ?? [], filter, today)}` from the list's tasks, so it offers only what they have. The words do not narrow the choices.
- **duplicate** ("Planner: duplicate a list"): `ListTools` gets `onDuplicate`, which calls `actions.duplicateList(list.id)` and, when it gives an id, goes to that list.
- **print** ("Planner: print a list"): `ListTools` gets `onPrint`, which calls `window.print()`.
- **colour** ("Planner: a colour theme for each list"): `ListTools` gets `onColour`, which calls `actions.listColour(list.id, c)`, and `TaskView` gets `colour={listColour(list)}`.
- **grid** ("Grid view should be available on all lists"): ListTools gets `onShow`, which calls `actions.listShow(list.id, show)`. When `listShow(list)` is `grid`, TaskView gets `grid`: a `SearchGrid` of the shown tasks still to do, with the list's `layoutId` and `onOpen`.
- **row-facts** ("In list view the fields displayed should match the chosen layout"): when `listLayout(data, list.id)` is not null, TaskView gets `rowFacts`: `(t) => rowFacts(data, t, list.layoutId, today)`; with no layout it gets none, so the rows look as before.
- **grid-edit** ("Grid view should allow in place editing of data"): the list's `SearchGrid` gets `onSave={actions.save}`.
- **task-layout** ("Work out how tasks layout can be stick eg does each task store its layout. Default is how list layout or option to show tasks layout."): each task's row facts come from `taskLayout(data, task)`: `rowFacts(data, task, layout.id, today)` when it has one, undefined when not.
- **export** ("Export a list to json to email its details"): `onExport` makes `listExport(data, list.id)` and, when there is one, calls `shareOrDownload(window, listFileName(list.name, today), exportJson(file), 'application/json', list.name)`.

- **hide-done** ("Lists filters and search should  should optionally hide completed or not include them including in count totals displayed"): the list's tasks page (`FilteredList`) calls `useHideDone(listPlace(list.id))`. While it is true, the tasks given to `useShown` are `withoutDone(all, true)`, so the filters, `filterChoices`, the `total` in "Showing N of M", `TaskView` and its Completed section all leave the done tasks out. Example: three tasks, one done, with Due date set to "Has a due date" matching one open task and the done one: "Showing 2 of 3 tasks." while showing, "Showing 1 of 2 tasks." while hiding. The page is not remade for each list, and the hook holds every place, so moving to another list shows that list's own choice.
- **hide-done-switch**: `useShown` takes an optional `extra` (a `ReactNode`) and passes it to `ListFilters` as its `children`. The list's tasks page passes `<HideDoneSwitch hide={hideDone} onHide={setHideDone} />`, so the switch sits in the filters row. The page for ticking several tasks (`SelectList`) passes none, so it has no switch: it shows only tasks still to do anyway. Clear filters leaves the switch as it is.

These rules are for "Filtering and searching should be combined and available on each list and an easy way to do advanced searching called rather than pressing enter in search box":
- **search-words**: `ListPage` holds the list's search words with `useState`, called at its top before any return, as `{ listId, words }`, starting with `words: ''`. Both `FilteredList` and `SelectList` get `words` and `onWords`, and pass them to `useShown`, which passes them to `ListFilters`. `useShown`'s tasks are the ones the filter lets through and for which `hasWords(task, words)` is true, in order. `shown` in "Showing N of M" counts them and `total` is still every task given to `useShown`. Example: Milk, Bread (notes "Get oat milk too") and Eggs, with words `MILK`, show Milk and Bread, "Showing 2 of 3 tasks."; then Due date "Has a due date" leaves Milk, "Showing 1 of 3 tasks."
- **search-fresh**: when `listId` changes, the words are emptied straight away, set during render as `TopBar` does with its query: `if (search.listId !== listId) setSearch({ listId, words: '' })`. So the box starts empty on every list, even one visited before. Going from a list to its Select tasks page, or back, keeps the same `listId` and so keeps the words.
- **search-filtered**: `useShown` returns `filtered: isFiltered(filter) || searching` and `searching`, where `searching` is `words.trim() !== ''`. While `filtered`, `TaskView` gets neither `onMove` nor `onOrder`, so the tasks cannot be dragged or moved, as with a filter.
- **search-empty**: the empty text is checked in this order: while `searching`, `No tasks in this list match "` + the words trimmed + `".`; otherwise while a filter is on, `No tasks match these filters.`; otherwise, while hiding and the list has a done task, `Nothing left to do. Completed tasks are hidden.`; otherwise `No tasks in this list yet.`
- **search-advanced**: on the list's tasks page, `ListFilters` gets `onAdvanced`, which calls `go(routeHash({ app: 'planner', view: 'advanced-search', params: startParams({ words, listIds: [list.id] }) }))`, so Advanced search opens with this list as a condition and the words as "Title or notes". Example: words ` milk ` on `shop` go to `#/planner/advanced-search?q=milk&lists=shop`; no words go to `#/planner/advanced-search?lists=shop`. The Select tasks page gives no `onAdvanced`, so it has no such button.

## Shape
```tsx
export function ListPage({ data, today, listId, selecting, selectedId, actions, go, onOpen }: ListPageProps): JSX.Element {
  // Before any return, so the hooks run in the same order every time.
  const [search, setSearch] = useState({ listId, words: '' })
  if (search.listId !== listId) setSearch({ listId, words: '' })
  const words = search.listId === listId ? search.words : ''
  const onWords = (next: string) => setSearch({ listId, words: next })
  // ...as now, passing words={words} onWords={onWords} to FilteredList and SelectList...
}

function useShown(data: PlannerData, listId: string, all: Task[], today: DateString, words: string, onWords: (w: string) => void, extra?: ReactNode, onAdvanced?: () => void) {
  // ...as now, then:
  const tasks = filterTasks(all, filter, today, (open ?? []).map((p) => p.id)).filter((t) => hasWords(t, words))
  const searching = words.trim() !== ''
  const filters = <ListFilters filter={filter} onFilter={setFilter} plans={open} shown={tasks.length} total={all.length} choices={choices}
    words={words} onWords={onWords} onAdvanced={onAdvanced}>{extra}</ListFilters>
  return { tasks, open, filters, filtered: isFiltered(filter) || searching, searching }
}

function FilteredList({ data, today, list, sorts, tasks: all, lists, selectedId, actions, go, onOpen, words, onWords }: FilteredListProps): JSX.Element {
  const [hideDone, setHideDone] = useHideDone(listPlace(list.id))
  const advanced = () => go(routeHash({ app: 'planner', view: 'advanced-search', params: startParams({ words, listIds: [list.id] }) }))
  const { tasks, filters, filtered, searching } = useShown(data, list.id, withoutDone(all, hideDone), today, words, onWords, <HideDoneSwitch hide={hideDone} onHide={setHideDone} />, advanced)
  const emptyText = searching ? 'No tasks in this list match "' + words.trim() + '".'
    : filtered ? 'No tasks match these filters.'
      : hideDone && all.some((t) => t.done) ? 'Nothing left to do. Completed tasks are hidden.' : 'No tasks in this list yet.'
  // ...as now, with emptyText={emptyText} on TaskView, and onMove and onOrder only while neither list.sort nor filtered...
}
```

## Out of scope
Finding the list from the address, and the open task's details: `PlannerApp.tsx` does both. Keeping the switch's choice: `HideDoneSwitch.tsx`. Which tasks hold the words: `hasWords` in `views.ts`. The words are not kept when the page is left.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import type { JSX, ReactNode } from 'react'
=======
import { useState, type JSX, type ReactNode } from 'react'
>>>>>>> REPLACE
<<<<<<< SEARCH
import { listTasks, liveLists } from './views.ts'
=======
import { hasWords, listTasks, liveLists } from './views.ts'
import { startParams } from './searchStart.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
export function ListPage({ data, today, listId, selecting, selectedId, actions, go, onOpen }: ListPageProps): JSX.Element {
  const lists = liveLists(data)
=======
export function ListPage({ data, today, listId, selecting, selectedId, actions, go, onOpen }: ListPageProps): JSX.Element {
  // Before any return, so the hooks run in the same order every time.
  const [search, setSearch] = useState({ listId, words: '' })
  if (search.listId !== listId) setSearch({ listId, words: '' })
  const words = search.listId === listId ? search.words : ''
  const onWords = (next: string) => setSearch({ listId, words: next })
  const lists = liveLists(data)
>>>>>>> REPLACE
<<<<<<< SEARCH
  if (!selecting) return <FilteredList data={data} today={today} list={shown} sorts={sorts} tasks={tasks} lists={lists} selectedId={selectedId} actions={actions} go={go} onOpen={onOpen} />
=======
  if (!selecting) return <FilteredList data={data} today={today} list={shown} sorts={sorts} tasks={tasks} lists={lists} selectedId={selectedId} actions={actions} go={go} onOpen={onOpen}
    words={words} onWords={onWords} />
>>>>>>> REPLACE
<<<<<<< SEARCH
    onDone={() => go(routeHash({ app: 'planner', view: 'list', id: list.id }))} />
=======
    words={words} onWords={onWords} onDone={() => go(routeHash({ app: 'planner', view: 'list', id: list.id }))} />
>>>>>>> REPLACE
<<<<<<< SEARCH
function useShown(data: PlannerData, listId: string, all: Task[], today: DateString, extra?: ReactNode) {
=======
function useShown(data: PlannerData, listId: string, all: Task[], today: DateString, words: string, onWords: (w: string) => void, extra?: ReactNode, onAdvanced?: () => void) {
>>>>>>> REPLACE
<<<<<<< SEARCH
  const tasks = filterTasks(all, filter, today, (open ?? []).map((p) => p.id))
=======
  const tasks = filterTasks(all, filter, today, (open ?? []).map((p) => p.id)).filter((t) => hasWords(t, words))
  const searching = words.trim() !== ''
>>>>>>> REPLACE
<<<<<<< SEARCH
  const filters = <ListFilters filter={filter} onFilter={setFilter} plans={open} shown={tasks.length} total={all.length} choices={choices}>{extra}</ListFilters>
  return { tasks, open, filters, filtered: isFiltered(filter) }
=======
  const filters = <ListFilters filter={filter} onFilter={setFilter} plans={open} shown={tasks.length} total={all.length} choices={choices}
    words={words} onWords={onWords} onAdvanced={onAdvanced}>{extra}</ListFilters>
  return { tasks, open, filters, filtered: isFiltered(filter) || searching, searching }
>>>>>>> REPLACE
<<<<<<< SEARCH
interface SelectListProps extends Pick<ListPageProps, 'data' | 'today' | 'actions'> {
=======
/** The list's search words, and what changes them. */
interface WordsProps {
  words: string
  onWords: (words: string) => void
}

interface SelectListProps extends Pick<ListPageProps, 'data' | 'today' | 'actions'>, WordsProps {
>>>>>>> REPLACE
<<<<<<< SEARCH
function SelectList({ data, today, list, tasks: all, lists, actions, onDone }: SelectListProps): JSX.Element {
  const { tasks, open, filters } = useShown(data, list.id, all, today)
=======
function SelectList({ data, today, list, tasks: all, lists, actions, onDone, words, onWords }: SelectListProps): JSX.Element {
  const { tasks, open, filters } = useShown(data, list.id, all, today, words, onWords)
>>>>>>> REPLACE
<<<<<<< SEARCH
interface FilteredListProps extends Pick<ListPageProps, 'data' | 'today' | 'selectedId' | 'actions' | 'go' | 'onOpen'> {
=======
interface FilteredListProps extends Pick<ListPageProps, 'data' | 'today' | 'selectedId' | 'actions' | 'go' | 'onOpen'>, WordsProps {
>>>>>>> REPLACE
<<<<<<< SEARCH
function FilteredList({ data, today, list, sorts, tasks: all, lists, selectedId, actions, go, onOpen }: FilteredListProps): JSX.Element {
=======
function FilteredList({ data, today, list, sorts, tasks: all, lists, selectedId, actions, go, onOpen, words, onWords }: FilteredListProps): JSX.Element {
>>>>>>> REPLACE
<<<<<<< SEARCH
  const { tasks, filters, filtered } = useShown(data, list.id, withoutDone(all, hideDone), today, <HideDoneSwitch hide={hideDone} onHide={setHideDone} />)
  const emptyText = filtered ? 'No tasks match these filters.'
=======
  const advanced = () => go(routeHash({ app: 'planner', view: 'advanced-search', params: startParams({ words, listIds: [list.id] }) }))
  const { tasks, filters, filtered, searching } = useShown(data, list.id, withoutDone(all, hideDone), today, words, onWords,
    <HideDoneSwitch hide={hideDone} onHide={setHideDone} />, advanced)
  const emptyText = searching ? 'No tasks in this list match "' + words.trim() + '".'
    : filtered ? 'No tasks match these filters.'
>>>>>>> REPLACE
```
