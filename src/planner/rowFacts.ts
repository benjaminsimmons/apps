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
