# menu WeekView.tsx

**File:** `src/menu/WeekView.tsx`
**Tests:** `tests/menu-WeekView.test.tsx`
**Depends on:** `src/shared/dates.ts`, `src/menu/views.ts`

## Purpose
This week day by day, as the home page of the Menu planner: which meal is eaten on which day, the best-before
date that put it there, a warning when food would be past its date, and buttons to move a meal earlier or later.

## Interface
```ts
import type { JSX } from 'react'
import type { PlanDay } from './views.ts'

export interface WeekViewProps {
  /** `planDays(data)`. */
  days: PlanDay[]
  /** True when any best-before date is recorded this week. */
  hasDates: boolean
  /** True when the order was changed by hand. */
  byHand: boolean
  onMove: (mealId: string, step: -1 | 1) => void
  onSort: () => void
}

export function WeekView(props: WeekViewProps): JSX.Element
```

## Rules
- **section**: a `<section className="week" aria-labelledby="view-title">` starting with `<h1 id="view-title">` reading `This week`.
- **empty**: with no days, only `<p className="empty">` reading `No meals picked yet.` and a `<p>` holding `<a href="#/menu/pick">Pick this week's meals</a>` follow.
- **subtitle**: otherwise first `<p className="subtitle">` reading `In the order you set.` when `byHand`, or `Meals with the soonest best-before dates come first.` when not.
- **pick-more**: then, when there are fewer than 7 days, a `<p>` reading `n of 7 meals picked. ` followed by `<a href="#/menu/pick">Pick more</a>`.
- **no-dates**: then, when `hasDates` is false, a `<p>` reading `No best-before dates yet. ` followed by `<a href="#/menu/dates">Record them after shopping</a>` and `.`
- **plan**: then `<ol className="week-plan">` with one `<li>` per day, in order, `className` `plan-day`, or `plan-day late` when the day is `late`, holding: `<span className="day-label">` with the day's `label`; `<span className="meal-name">` holding a link to `'#/menu/meal/' + encodeURIComponent(meal.id)` with the meal's name; `<span className="use-by">` reading `Best before ` + `dayLabel(useBy)`, only when `useBy` is not null; `<span className="late-note">` reading `Past its best-before by then`, only when `late`; and `<span className="moves">` holding two `type="button"` buttons with `className="secondary"`.
- **moves**: the first reads `Earlier`, with `aria-label={'Move ' + meal.name + ' earlier'}`, `disabled` on the first day, calling `onMove(meal.id, -1)`; the second reads `Later`, with `aria-label={'Move ' + meal.name + ' later'}`, `disabled` on the last day, calling `onMove(meal.id, 1)`.
- **sort**: after the `</ol>`, a `type="button"` button reading `Sort by best-before dates` that calls `onSort()`.

## Shape
```tsx
import type { JSX } from 'react'
import { dayLabel } from '../shared/dates.ts'
import type { PlanDay } from './views.ts'

// one day:
<li key={d.meal.id} className={d.late ? 'plan-day late' : 'plan-day'}>
  <span className="day-label">{d.label}</span>
  <span className="meal-name"><a href={'#/menu/meal/' + encodeURIComponent(d.meal.id)}>{d.meal.name}</a></span>
  {d.useBy !== null && <span className="use-by">{'Best before ' + dayLabel(d.useBy)}</span>}
  {d.late && <span className="late-note">Past its best-before by then</span>}
  <span className="moves">
    <button type="button" className="secondary" aria-label={'Move ' + d.meal.name + ' earlier'} disabled={i === 0} onClick={() => props.onMove(d.meal.id, -1)}>Earlier</button>
    <button type="button" className="secondary" aria-label={'Move ' + d.meal.name + ' later'} disabled={i === props.days.length - 1} onClick={() => props.onMove(d.meal.id, 1)}>Later</button>
  </span>
</li>
```
The use-by text is written as one string, `{'Best before ' + dayLabel(d.useBy)}`, so the span's text is exactly `Best before Tue 5 Jan`.

## Out of scope
Dragging meals (every control is a button), changing the dates.
