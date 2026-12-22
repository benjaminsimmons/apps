# planner rowFacts.ts

**File:** `src/planner/rowFacts.ts`
**Tests:** `tests/planner-rowFacts.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/query.ts`, `src/planner/dates.ts`

## Purpose
The fields a task's row shows on a list with a task layout ("In list view the fields displayed should match the chosen layout"), as a pure function.

## Rules
- **order**: `rowFacts(data, task, layoutId, today)` gives, for each column of `gridColumns(data, layoutId)` in its order, `{ field, label, text }`, leaving out fields with no value.
- **text**: a due date is `formatDue`; notes are their first line, cut to 60 characters with `…` when longer; any other field is `cellText`, so a ticked check box shows `yes` and an unticked one is left out.
- **overdue**: a due date has `overdue: true` when it has passed and the task is not done, and `false` otherwise.

## Out of scope
Editing a field from its row.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { DateString, LayoutField, PlannerData, Task } from './types.ts'
import { cellText, gridColumns } from './query.ts'
import { formatDue, isOverdue } from './dates.ts'

/** One field shown small on a task's row: its name, what it holds, and for a due date whether it has passed. */
export interface RowFact {
  field: LayoutField
  label: string
  text: string
  overdue?: boolean
}

const NOTES_LENGTH = 60

/** What a field shows on a row: a due date as Today or Tomorrow, the first line of the notes cut short, a check box ticked as its name alone, and otherwise the grid's text. */
function factText(data: PlannerData, task: Task, field: LayoutField, today: DateString): string {
  if (field === 'due') return task.due === null ? '' : formatDue(task.due, today)
  if (field === 'notes') {
    const line = task.notes.trim().split('\n')[0].trim()
    return line.length > NOTES_LENGTH ? line.slice(0, NOTES_LENGTH - 1).trimEnd() + '…' : line
  }
  return cellText(data, task, field)
}

/** The fields of the layout that the task has a value for, in the layout's order, as its row shows them. */
export function rowFacts(data: PlannerData, task: Task, layoutId: string | null | undefined, today: DateString): RowFact[] {
  return gridColumns(data, layoutId).flatMap(({ field, label }): RowFact[] => {
    const text = factText(data, task, field, today)
    if (text === '') return []
    if (field === 'due') return [{ field, label, text, overdue: isOverdue(task.due, today) && !task.done }]
    return [{ field, label, text }]
  })
}
```
