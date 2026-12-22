import type { JSX } from 'react'
import type { PlannerData, Task } from './types.ts'
import { cellText, gridColumns } from './query.ts'
import { TASK_TYPE } from './useTaskDrop.ts'

export interface SearchGridProps {
  data: PlannerData
  tasks: Task[]
  layoutId: string | null | undefined
  onOpen: (taskId: string) => void
}

/** The results as a table: Title, then a column for each field of the layout. Pressing a title opens the task; a row can be dragged onto a plan or list in the menu. */
export function SearchGrid({ data, tasks, layoutId, onOpen }: SearchGridProps): JSX.Element {
  const columns = gridColumns(data, layoutId)
  return (
    <div className="search-grid">
      <table>
        <thead><tr><th scope="col">Title</th>{columns.map((c) => <th key={c.field} scope="col">{c.label}</th>)}</tr></thead>
        <tbody>
          {tasks.map((t) => (
            <tr key={t.id} draggable onDragStart={(e) => {
              e.dataTransfer.effectAllowed = 'move'
              e.dataTransfer.setData('text/plain', t.id)
              e.dataTransfer.setData(TASK_TYPE, t.id)
            }}>
              <td><button type="button" className="link" onClick={() => onOpen(t.id)}>{t.title}</button></td>
              {columns.map((c) => <td key={c.field}>{cellText(data, t, c.field)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
