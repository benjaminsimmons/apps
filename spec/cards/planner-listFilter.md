# planner listFilter.ts

**File:** `src/planner/listFilter.ts`
**Tests:** `tests/planner-listFilter.test.ts`
**Depends on:** `src/planner/types.ts`

## Purpose
A list's quick filters: which tasks they let through, and reading the choices kept in the browser.

## Rules
- **match**: Focus plan (none counts a finished or missing plan as none), priority and due date combine.
- **stored**: anything unreadable counts as no filter.

- **choices** ("Filters on a list should be filled with only options set on the list eg focus filter only includes docs plan entered on tasks on the list"): `filterChoices(tasks, plans, filter, today)` gives the plans (in the order given) that a task is in, whether a task has no plan (or one not given), and the priorities and due choices that at least one task matches, in the filter's usual order. The choice already made in `filter` is always kept, so the drop-down never loses its value.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import type { DateString, Task } from './types.ts'
=======
import type { DateString, FocusPlan, Task } from './types.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH

/** Each list's filter, as kept in this browser; anything unreadable counts as no filter. */
=======

/** What each filter can offer, other than All. */
export interface FilterChoices {
  /** The plans, in the order given, that a task has. */
  plans: FocusPlan[]
  /** True when a task has no plan, or one not among `plans` given. */
  noPlan: boolean
  priorities: Exclude<ListFilter['priority'], 'all'>[]
  dues: Exclude<ListFilter['due'], 'all'>[]
}

/** The choices that match at least one of the tasks, so a filter never offers what the list does not have; the choice already made is always kept. `plans` are the plans that can be chosen. */
export function filterChoices(tasks: Task[], plans: FocusPlan[], f: ListFilter, today: DateString): FilterChoices {
  const ids = plans.map((p) => p.id)
  const has = <K extends 'priority' | 'due'>(part: K, value: ListFilter[K]) =>
    f[part] === value || filterTasks(tasks, { ...NO_FILTER, [part]: value }, today, ids).length > 0
  return {
    plans: plans.filter((p) => p.id === f.plan || tasks.some((t) => t.focusId === p.id)),
    noPlan: f.plan === 'none' || tasks.some((t) => t.focusId === null || !ids.includes(t.focusId)),
    priorities: (['high', 'medium', 'low', 'none'] as const).filter((v) => has('priority', v)),
    dues: (['none', 'overdue', 'today', 'set'] as const).filter((v) => has('due', v)),
  }
}

/** Each list's filter, as kept in this browser; anything unreadable counts as no filter. */
>>>>>>> REPLACE
```
