# planner listFilter.ts

**File:** `src/planner/listFilter.ts`
**Tests:** `tests/planner-listFilter.test.ts`
**Depends on:** `src/planner/types.ts`

## Purpose
A list's quick filters: which tasks they let through, and reading the choices kept in the browser.

## Rules
- **match**: Focus plan (none counts a finished or missing plan as none), priority and due date combine.
- **stored**: anything unreadable counts as no filter.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { DateString, Task } from './types.ts'

/** A list's quick filter. Each part is 'all' when it does not narrow the list. */
export interface ListFilter {
  /** 'none' for tasks with no Focus plan, or a plan's id. */
  plan: string
  priority: 'all' | 'high' | 'medium' | 'low' | 'none'
  due: 'all' | 'none' | 'overdue' | 'today' | 'set'
}

export const NO_FILTER: ListFilter = { plan: 'all', priority: 'all', due: 'all' }
const PRIORITIES: string[] = ['all', 'high', 'medium', 'low', 'none']
const DUES: string[] = ['all', 'none', 'overdue', 'today', 'set']

export function isFiltered(f: ListFilter): boolean {
  return f.plan !== 'all' || f.priority !== 'all' || f.due !== 'all'
}

/** The tasks the filter lets through. A task whose plan no longer exists, or is finished, counts as having none. */
export function filterTasks(tasks: Task[], f: ListFilter, today: DateString, planIds: string[]): Task[] {
  return tasks.filter((t) => {
    const plan = t.focusId !== null && planIds.includes(t.focusId) ? t.focusId : null
    if (f.plan === 'none' ? plan !== null : f.plan !== 'all' && plan !== f.plan) return false
    if (f.priority !== 'all' && (t.priority === '' ? 'none' : t.priority) !== f.priority) return false
    switch (f.due) {
      case 'none': return t.due === null
      case 'overdue': return !t.done && t.due !== null && t.due < today
      case 'today': return t.due === today
      case 'set': return t.due !== null
      default: return true
    }
  })
}

/** Each list's filter, as kept in this browser; anything unreadable counts as no filter. */
export function readFilters(text: string | null): Record<string, ListFilter> {
  let raw: unknown
  try { raw = JSON.parse(text ?? '{}') } catch { return {} }
  const out: Record<string, ListFilter> = {}
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return out
  for (const [id, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v !== 'object' || v === null) continue
    const r = v as Record<string, unknown>
    out[id] = {
      plan: typeof r.plan === 'string' ? r.plan : 'all',
      priority: PRIORITIES.includes(r.priority as string) ? (r.priority as ListFilter['priority']) : 'all',
      due: DUES.includes(r.due as string) ? (r.due as ListFilter['due']) : 'all',
    }
  }
  return out
}
```
