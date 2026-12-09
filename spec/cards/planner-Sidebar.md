# planner Sidebar.tsx

**File:** `src/planner/Sidebar.tsx`
**Tests:** `tests/planner-Sidebar.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/views.ts`, `src/shared/router.ts`, `src/shared/records.ts`

## Purpose
The side column, as in Microsoft To Do: My Day, Important and Planned, then the person's own lists with how many
tasks are left in each, a box to make a new list, and links to the other Planner pages. Every item is an ordinary
link with its own web address, so it also works for someone using a keyboard or an AI assistant.

## Interface
```ts
import type { JSX } from 'react'
import type { DateString, PlannerData } from './types.ts'

export interface SidebarProps {
  data: PlannerData
  today: DateString
  /** Which page is shown: 'my-day', 'important', 'planned', 'list:' + a list id, 'focus', 'transfer', 'summary', 'settings', 'guide', 'how-it-works' or 'for-ai'. */
  current: string
  onAddList: (name: string) => boolean
}

export function Sidebar(props: SidebarProps): JSX.Element
```

## Rules
- **nav**: everything is inside `<nav className="sidebar" aria-label="Planner">`.
- **smart-lists**: first a `<ul className="views">` with links to My Day, Important and Planned. Their `href`s are `routeHash({ app: 'planner', view: 'my-day' })`, `'important'` and `'planned'`. Each link's text is the name, followed by `<span className="count">` with a number only when the number is above 0: My Day counts `openCount(myDayTasks(data, today))`, Important counts `importantTasks(data).length`, Planned counts `plannedTasks(data).length`.
- **lists**: then `<h2>` reading `Lists` and a `<ul className="lists">` with one link per live list (`liveLists(data)`), `href` `routeHash({ app: 'planner', view: 'list', id: list.id })`, showing the list's name, then, when `data.settings.extras` is true and the list's `areaId` is the id of a live area, `<span className="area">` with that area's name, then the count span for `openCount(listTasks(data, list.id))` when above 0.
- **current**: the link for the page named by `current` has `aria-current="page"`; no other link has `aria-current`. A list's link is current when `current` is `'list:' + list.id`.
- **new-list**: then a `<form className="new-list">` with a visible `<label htmlFor="new-list">` reading `New list`, `<input id="new-list" type="text" autoComplete="off">` and `<button type="submit">` reading `Add list`. Submitting calls `preventDefault()` and `onAddList(text)`; the input is emptied only when that returns true.
- **more-links**: last a `<ul className="more">` with links, in this order: `Focus plans` (view `focus`, only when `data.settings.extras` is true), `Import and export` (`transfer`), `Summary` (`summary`), `Settings` (`settings`), `Guide` (`guide`), `How it works` (`how-it-works`), `For AI assistants` (`for-ai`), and `All apps` with `href` `'#/'`.

## Out of scope
Grouping lists under area headings, reordering, collapsing the sidebar.
