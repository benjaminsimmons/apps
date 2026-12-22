# planner listShow.ts

**File:** `src/planner/listShow.ts`
**Tests:** `tests/planner-listShow.test.ts`
**Depends on:** `src/planner/types.ts`, `src/shared/records.ts`

## Purpose
How each list's page shows its tasks ("Grid view should be available on all lists"): reading a list's List or Grid choice and saving it, as pure functions.

## Rules
- **read**: `listShow(list)` gives `grid` only when the list's `show` is `grid`; left out or any other value gives `list`, so a value from a later version shows the usual list.
- **set**: `setListShow(data, listId, show, now)` sets `show` and `updatedAt` on a live list, and leaves `show` out for `list`. Other lists keep the same object; a missing or deleted list returns the same data object.

## Out of scope
Other ways of showing a list, such as a board.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { ListShow, PlannerData, PlannerList } from './types.ts'
import { live } from '../shared/records.ts'

/** How the list's page shows its tasks: `grid` only when it was chosen, so a missing or unknown value shows the usual list. */
export function listShow(list: PlannerList): ListShow {
  return list.show === 'grid' ? 'grid' : 'list'
}

/** Saves how a live list shows its tasks, with its change time; `list` is left out. A missing or deleted list returns the same data. */
export function setListShow(data: PlannerData, listId: string, show: ListShow, now: Date): PlannerData {
  if (!live(data.lists).some((l) => l.id === listId)) return data
  const change = (l: PlannerList): PlannerList => {
    const changed: PlannerList = { ...l, show, updatedAt: now.toISOString() }
    if (show !== 'grid') delete changed.show
    return changed
  }
  return { ...data, lists: data.lists.map((l) => (l.id === listId ? change(l) : l)) }
}
```
