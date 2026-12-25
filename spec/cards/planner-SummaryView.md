# planner SummaryView.tsx

**File:** `src/planner/SummaryView.tsx`
**Tests:** `tests/planner-SummaryView.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/views.ts`, `src/planner/dates.ts`, `src/planner/focus.ts`, `src/planner/customFields.ts`

## Purpose
A plain-text summary of where things stand, for reading at a glance, by a screen reader, or by an AI assistant
asked "what's on my plate today?".

## Interface
```ts
import type { JSX } from 'react'
import type { DateString, PlannerData } from './types.ts'

export function SummaryView(props: { data: PlannerData; today: DateString }): JSX.Element
```

## Rules
- **heading**: a `<section aria-labelledby="view-title">` with `<h1 id="view-title">` reading `Summary` and a `<p>` reading `'Today is ' + today + '.'`
- **my-day**: `<h2>` reading `My Day`, then a `<ul>` with one `<li>` per task in `myDayTasks(data, today)`, done ones included, reading the title alone: every task in My Day is due today, so no due date is added (Planner: My Day shows every task due today, as a filter). When there are none, a `<p>` reading `Nothing in My Day.` instead.
- **overdue**: `<h2>` reading `Overdue`, then a `<ul>` with one `<li>` per task in `overdueTasks(data, today)` reading `title + ', due ' + formatDue(due, today) + ', in ' + the list's name`. When there are none, a `<p>` reading `Nothing overdue.` instead.
- **lists**: `<h2>` reading `Lists`, then a `<ul>` with one `<li>` per list in `activeLists(data)` (from `views.ts`; lists in an archived area are left out ("Allow lists to be grouped for example I may want to have a group called archive where I put this in so they're off the screen but I can restore them into an active group")) reading `name + ': ' + openCount(listTasks(data, list.id)) + ' to do'`.
- **focus**: only when `data.settings.extras` is true and `openPlans(data)` is not empty: `<h2>` reading `Focus plans`, then a `<ul>` with one `<li>` per plan in `openPlans(data)`, in that order, reading `name + ': ' + done + ' of ' + total + ' done, ends ' + formatDue(end, today) + '.'` (from `planProgress`).
- **custom-fields**: with any live field, an `h2` `Custom fields` and a list: the name, its type (and a drop-down's options), and how many tasks still to do have a value.

## Out of scope
Links, buttons, charts.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
                {task.title}, due {formatDue(task.due!, today)}, in {list?.name}
=======
                {task.title}, due {task.due === null ? '' : formatDue(task.due, today)}, in {list?.name}
>>>>>>> REPLACE
```
