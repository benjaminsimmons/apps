# planner AdvancedSearchView.tsx

**File:** `src/planner/AdvancedSearchView.tsx`
**Tests:** `tests/planner-AdvancedSearchView.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/query.ts`, `src/planner/searchDraft.ts`, `src/planner/layouts.ts`, `src/planner/ConditionRow.tsx`, `src/planner/SearchGrid.tsx`, `src/planner/searchActions.ts`, `src/planner/SelectTasks.tsx`

## Purpose
The Advanced search page.

## Rules
- **page**: Saved, Done, the groups with their conditions, Add OR group, Show as, the grid's layout, saving, and the results, which follow every change.
- **select** ("Combine filter, search and select to do bulk    Moves"): with `select` given and results found, a `Select` button turns the page into `SelectTasks` titled `Select search results` with the results. Its actions are `select`'s; Cancel, or an action that worked, brings the search back as it was.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import type { SearchActions } from './searchActions.ts'

=======
import type { SearchActions } from './searchActions.ts'
import { SelectTasks, type SelectActions } from './SelectTasks.tsx'

>>>>>>> REPLACE
<<<<<<< SEARCH
  renderList: (tasks: Task[]) => JSX.Element
}
=======
  renderList: (tasks: Task[]) => JSX.Element
  /** What can be done to results ticked after pressing Select; the Select button shows only when this is given. */
  select?: SelectActions
}
>>>>>>> REPLACE
<<<<<<< SEARCH
  const [dragging, setDragging] = useState<At | null>(null)
  const fields = searchFields(data)
=======
  const [dragging, setDragging] = useState<At | null>(null)
  const [selecting, setSelecting] = useState(false)
  const fields = searchFields(data)
>>>>>>> REPLACE
<<<<<<< SEARCH
  const over = (e: DragEvent) => { if (dragging !== null) e.preventDefault() }
  const nameBox = <><label htmlFor="search-name">Name</label><input id="search-name" type="text" autoComplete="off" value={name} onChange={(e) => { setName(e.target.value); setNote('') }} /></>
=======
  const over = (e: DragEvent) => { if (dragging !== null) e.preventDefault() }
  if (selecting && props.select !== undefined) {
    return <SelectTasks {...props.select} title="Select search results" tasks={tasks} onDone={() => setSelecting(false)} />
  }
  const nameBox = <><label htmlFor="search-name">Name</label><input id="search-name" type="text" autoComplete="off" value={name} onChange={(e) => { setName(e.target.value); setNote('') }} /></>
>>>>>>> REPLACE
<<<<<<< SEARCH
      {note !== '' && <p role="status">{note}</p>}
      {draft.show === 'grid' ? <SearchGrid data={data} tasks={tasks} layoutId={draft.layoutId} onOpen={props.onOpen} /> : props.renderList(tasks)}
=======
      {note !== '' && <p role="status">{note}</p>}
      {props.select !== undefined && tasks.length > 0 && <button type="button" className="secondary select-open" onClick={() => setSelecting(true)}>Select</button>}
      {draft.show === 'grid' ? <SearchGrid data={data} tasks={tasks} layoutId={draft.layoutId} onOpen={props.onOpen} /> : props.renderList(tasks)}
>>>>>>> REPLACE
```
