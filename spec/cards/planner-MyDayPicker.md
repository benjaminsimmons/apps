# planner MyDayPicker.tsx

**File:** `src/planner/MyDayPicker.tsx`
**Tests:** `tests/planner-MyDayPicker.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/dates.ts`, `src/planner/views.ts`, `src/planner/taskSort.ts`

## Purpose
The My Day page's browser of open tasks, for adding them to today ("Add to my day feature. Quick browse of task for high priority date filter search text").

## Interface
```ts
export interface MyDayPickerProps {
  data: PlannerData
  today: DateString
  /** Makes the task due today; true when it was saved. */
  onAdd: (taskId: string) => boolean
}

export function MyDayPicker({ data, today, onAdd }: MyDayPickerProps): JSX.Element
```

## Rules
- **closed**: one button until it is opened; Done closes it and forgets the search.
- **find**: a search box and a Show box; High priority shows only with the extras on.
- **add**: each row has an Add to My Day button that calls `onAdd`; when that returns true a `role="status"` says what was added.

## Shape
The whole file, exactly:
```tsx
import { useState, type JSX } from 'react'
import type { DateString, PlannerData } from './types.ts'
import { formatDue } from './dates.ts'
import { liveLists } from './views.ts'
import { pickTasks, type PickShow } from './taskSort.ts'

export interface MyDayPickerProps {
  data: PlannerData
  today: DateString
  /** Makes the task due today; true when it was saved. */
  onAdd: (taskId: string) => boolean
}

export function MyDayPicker({ data, today, onAdd }: MyDayPickerProps): JSX.Element {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [show, setShow] = useState<PickShow>('all')
  const [added, setAdded] = useState('')
  if (!open) return <button type="button" className="secondary" onClick={() => setOpen(true)}>Add tasks from your lists</button>

  const tasks = pickTasks(data, search, show, today)
  const names = new Map(liveLists(data).map((l) => [l.id, l.name]))
  const close = () => { setOpen(false); setSearch(''); setShow('all'); setAdded('') }
  return (
    <section className="day-picker" aria-label="Add tasks from your lists">
      <div className="planned-tools">
        <div className="field">
          <label htmlFor="day-search">Find a task</label>
          <input id="day-search" type="search" autoComplete="off" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="day-show">Show</label>
          <select id="day-show" value={show} onChange={(e) => setShow(e.target.value as PickShow)}>
            <option value="all">All</option>
            <option value="starred">Starred</option>
            {data.settings.extras && <option value="high">High priority</option>}
            <option value="overdue">Overdue</option>
            <option value="week">Next 7 days</option>
            <option value="undated">No due date</option>
          </select>
        </div>
        <button type="button" onClick={close}>Done</button>
      </div>
      <p role="status">{added}</p>
      {tasks.length === 0 && <p className="empty">No tasks match.</p>}
      <ul className="tasks" aria-label="Tasks you can add">
        {tasks.map((t) => (
          <li key={t.id} className="pick-row">
            <span className="pick-title">
              {t.title}
              <span className="pick-facts">{[names.get(t.listId), t.due !== null ? formatDue(t.due, today) : ''].filter(Boolean).join(' · ')}</span>
            </span>
            <button type="button" className="secondary" aria-label={'Add to My Day: ' + t.title}
              onClick={() => { if (onAdd(t.id)) setAdded(`Added to My Day: ${t.title}`) }}>Add to My Day</button>
          </li>
        ))}
      </ul>
    </section>
  )
}
```

## Out of scope
Saving (the page passes the actions in), and the styles (`styles-planner.css`).
