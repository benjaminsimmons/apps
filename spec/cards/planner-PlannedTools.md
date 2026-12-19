# planner PlannedTools.tsx

**File:** `src/planner/PlannedTools.tsx`
**Tests:** `tests/planner-PlannedTools.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/taskSort.ts`

## Purpose
The Show and Group by boxes of the Planned page ("Planner: filter the Planned page by Overdue, Today, Tomorrow, This week and Later, as in Microsoft To Do", "Allow planned to be grouped by list or focus plan and sorted by date").

## Interface
```ts
export interface PlannedChoice {
  show: PlannedShow
  by: GroupBy
}

export function usePlannedChoice(): [PlannedChoice, (choice: PlannedChoice) => void]

export interface PlannedToolsProps {
  choice: PlannedChoice
  onChoice: (choice: PlannedChoice) => void
  today: DateString
  /** True when the planning extras are on, so Focus plan can be picked. */
  extras: boolean
}

export function PlannedTools({ choice, onChoice, today, extras }: PlannedToolsProps): JSX.Element
```

## Rules
- **choices**: Show offers every choice of `plannedShows(today)`; Group by offers Nothing, List and, only with the extras on, Focus plan.
- **remembered**: both choices are kept in `localStorage` under `planner-planned`; anything unreadable counts as All planned and Nothing.

## Shape
The whole file, exactly:
```tsx
import { useState, type JSX } from 'react'
import type { DateString } from './types.ts'
import { plannedShows, type GroupBy, type PlannedShow } from './taskSort.ts'

export interface PlannedChoice {
  show: PlannedShow
  by: GroupBy
}

const ITEM = 'planner-planned'
const SHOWS: string[] = ['all', 'overdue', 'today', 'tomorrow', 'week', 'later']
const GROUPS: string[] = ['none', 'list', 'plan']

/** The Planned page's choices, kept in this browser; anything unreadable counts as All planned, not grouped. */
export function usePlannedChoice(): [PlannedChoice, (choice: PlannedChoice) => void] {
  const [choice, setChoice] = useState<PlannedChoice>(() => {
    const [show, by] = (localStorage.getItem(ITEM) ?? '').split(' ')
    return { show: SHOWS.includes(show) ? (show as PlannedShow) : 'all', by: GROUPS.includes(by) ? (by as GroupBy) : 'none' }
  })
  const choose = (next: PlannedChoice) => {
    localStorage.setItem(ITEM, next.show + ' ' + next.by)
    setChoice(next)
  }
  return [choice, choose]
}

export interface PlannedToolsProps {
  choice: PlannedChoice
  onChoice: (choice: PlannedChoice) => void
  today: DateString
  /** True when the planning extras are on, so Focus plan can be picked. */
  extras: boolean
}

export function PlannedTools({ choice, onChoice, today, extras }: PlannedToolsProps): JSX.Element {
  return (
    <div className="planned-tools">
      <div className="field">
        <label htmlFor="planned-show">Show</label>
        <select id="planned-show" value={choice.show} onChange={(e) => onChoice({ ...choice, show: e.target.value as PlannedShow })}>
          {plannedShows(today).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
        </select>
      </div>
      <div className="field">
        <label htmlFor="planned-group">Group by</label>
        <select id="planned-group" value={choice.by === 'plan' && !extras ? 'none' : choice.by}
          onChange={(e) => onChoice({ ...choice, by: e.target.value as GroupBy })}>
          <option value="none">Nothing</option>
          <option value="list">List</option>
          {extras && <option value="plan">Focus plan</option>}
        </select>
      </div>
    </div>
  )
}
```

## Out of scope
Saving (the page passes the actions in), and the styles (`styles-planner.css`).
