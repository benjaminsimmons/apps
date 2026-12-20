# planner DetailWhenFields.tsx

**File:** `src/planner/DetailWhenFields.tsx`
**Tests:** `tests/planner-DetailWhenFields.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/ClearDate.tsx`, `src/planner/RepeatFields.tsx`, `src/planner/detailDraft.ts`

## Purpose
The List, Due date, Reminder and Repeat fields of the Task details panel.

## Interface
```ts
export interface DetailWhenFieldsProps extends DetailFieldsProps {
  lists: PlannerList[]
}
export function DetailWhenFields({ draft, set, show, lists }: DetailWhenFieldsProps): JSX.Element
```

## Rules
- **show**: a field is there only when `show(<its key>)` is true. Each change calls `set` with only its own field.
- **clear**: the two date boxes are each in a `<span className="date-box">` with a `<ClearDate>` beside them.
- **repeat**: `RepeatFields` shows only for the `Custom` repeat.

## Out of scope
Saving, which is in `DetailPanel.tsx`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { JSX } from 'react'
import type { PlannerList } from './types.ts'
import { ClearDate } from './ClearDate.tsx'
import { RepeatFields } from './RepeatFields.tsx'
import type { DetailFieldsProps } from './detailDraft.ts'

export interface DetailWhenFieldsProps extends DetailFieldsProps {
  lists: PlannerList[]
}

/** The List, Due date, Reminder and Repeat fields of the Task details panel. */
export function DetailWhenFields({ draft, set, show, lists }: DetailWhenFieldsProps): JSX.Element {
  return (
    <>
      {show('list') && (
        <>
          <label htmlFor="detail-list">List</label>
          <select
            id="detail-list"
            value={draft.listId}
            onChange={(e) => set({ listId: e.target.value })}
          >
            {lists.map((list) => (
              <option key={list.id} value={list.id}>{list.name}</option>
            ))}
          </select>
        </>
      )}

      {show('due') && (
        <>
          <label htmlFor="detail-due">Due date</label>
          <span className="date-box">
            <input
              id="detail-due"
              type="date"
              value={draft.due}
              onChange={(e) => set({ due: e.target.value })}
            />
            <ClearDate box="detail-due" what="due date" />
          </span>
        </>
      )}

      {show('remind') && (
        <>
          <label htmlFor="detail-remind">Reminder</label>
          <span className="date-box">
            <input
              id="detail-remind"
              type="datetime-local"
              value={draft.remind}
              onChange={(e) => set({ remind: e.target.value })}
            />
            <ClearDate box="detail-remind" what="reminder" />
          </span>
        </>
      )}

      {show('repeat') && (
        <>
          <label htmlFor="detail-repeat">Repeat</label>
          <select
            id="detail-repeat"
            value={draft.repeat}
            onChange={(e) => set({ repeat: e.target.value as 'none' | 'daily' | 'weekdays' | 'weekly' | 'monthly' | 'yearly' })}
          >
            <option value="none">Does not repeat</option>
            <option value="daily">Every day</option>
            <option value="weekdays">Every weekday</option>
            <option value="weekly">Every week</option>
            <option value="monthly">Every month</option>
            <option value="yearly">Every year</option>
            <option value="custom">Custom</option>
          </select>

          {draft.repeat === 'custom' && (
            <RepeatFields
              rule={draft.rule}
              onChange={(r) => set({ rule: r })}
            />
          )}
        </>
      )}
    </>
  )
}
```
