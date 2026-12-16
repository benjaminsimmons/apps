# planner Sidebar.tsx

**File:** `src/planner/Sidebar.tsx`
**Tests:** `tests/planner-Sidebar.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/views.ts`, `src/planner/focus.ts`, `src/shared/router.ts`, `src/shared/records.ts`, `src/shared/Icon.tsx`

## Purpose
The side column, as in Microsoft To Do: My Day, Important and Planned, then the person's own lists with how many
tasks are left in each, a box to make a new list, and links to the other Planner pages. Every item is an ordinary
link with its own web address, so it also works for someone using a keyboard or an AI assistant.
On a computer it is a column on the left; on a phone the stylesheet turns it into a drawer that the top bar's
menu button opens (see `spec/design/DESIGN.md`).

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
  /** Called when any link in the menu is clicked, so the phone drawer can close. */
  onPick?: () => void
}

export function Sidebar(props: SidebarProps): JSX.Element
```

## Rules
- **nav**: everything is inside `<nav id="planner-menu" className="sidebar" aria-label="Planner">`.
- **link-shape**: every link in the menu holds, in order: an `<Icon>` (from `Icon.tsx`), then `<span className="name">` with the name, then the area and count spans where the rules below say. Icons: My Day `sun`, Important `star`, Planned `calendar`, each list `list`, Focus plans `target`, Import and export `swap`, Summary `chart`, Settings `settings`, Guide `book`, How it works `info`, For AI assistants `sparkle`, All apps `apps`. The icon is hidden from screen readers, so a link's name stays its text (example: My Day with one task reads `My Day1`).
- **list-items**: every link in the three lists sits in its own `<li>`; a `<ul>` holds only `<li>` elements, never a bare `<a>` (screen readers and the accessibility check need this). Every `<li>` holds exactly one link and nothing else: the `<h2>` reading `Lists` sits between `</ul>` of `views` and `<ul className="lists">`, outside both lists, never in an `<li>`.
- **pick**: clicking any link calls `onPick()` when it is given; the link still goes to its address (no `preventDefault`).
- **running-plan**: first, only when `data.settings.extras` is true and `runningPlans(data, today)` (from `focus.ts`) is not empty, a `<div className="running-plan">` (#336 (Planner: the running Focus plan at the top of the side panel)). The plan shown is the running plan whose id is saved in `localStorage` under `planner-running-plan`, or else the first running plan. The div holds `<a className="plan-link" href={routeHash({ app: 'planner', view: 'focus' })}>` (clicking it calls `onPick()` when given) with `<Icon name="target" />`, `<span className="name">` with the plan's name and `<span className="plan-facts">` reading `daysLeft(plan, today) + ' · ' + done + ' of ' + total + ' tasks done'` (from `planProgress`). When more than one plan is running, the div then holds `<label htmlFor="running-plan" className="sr-only">` reading `Show running plan` and `<select id="running-plan">` with one `<option value={plan.id}>` per running plan showing its name, set to the plan shown; choosing one shows it and saves its id under `planner-running-plan`. Read the saved id once with `useState(() => localStorage.getItem('planner-running-plan'))`.
- **smart-lists**: then a `<ul className="views">` with links to My Day, Important and Planned. Their `href`s are `routeHash({ app: 'planner', view: 'my-day' })`, `'important'` and `'planned'`. Each link's text is the name, followed by `<span className="count">` with a number only when the number is above 0: My Day counts `openCount(myDayTasks(data, today))`, Important counts `importantTasks(data).length`, Planned counts `plannedTasks(data).length`.
- **lists**: then `<h2>` reading `Lists` and a `<ul className="lists">` with one link per live list (`liveLists(data)`), `href` `routeHash({ app: 'planner', view: 'list', id: list.id })`, showing the list's name, then, when `data.settings.extras` is true and the list's `areaId` is the id of a live area, `<span className="area">` with that area's name, then the count span for `openCount(listTasks(data, list.id))` when above 0.
- **current**: the link for the page named by `current` has `aria-current="page"`; no other link has `aria-current`. A list's link is current when `current` is `'list:' + list.id`.
- **new-list**: then a `<form className="new-list">` with a visible `<label htmlFor="new-list">` reading `New list`, `<input id="new-list" type="text" autoComplete="off">` and `<button type="submit">` reading `Add list`. Submitting calls `preventDefault()` and `onAddList(text)`; the input is emptied only when that returns true.
- **more-links**: last a `<ul className="more">` with links, in this order: `Focus plans` (view `focus`, only when `data.settings.extras` is true), `Import and export` (`transfer`), `Summary` (`summary`), `Settings` (`settings`), `Guide` (`guide`), `How it works` (`how-it-works`), `For AI assistants` (`for-ai`), and `All apps` with `href` `'#/'`.

## Shape
The imports are exactly:
```tsx
import { useState, type JSX } from 'react'
import { routeHash } from '../shared/router.ts'
import { liveLists, myDayTasks, importantTasks, plannedTasks, openCount, listTasks } from './views.ts'
import { runningPlans, daysLeft, planProgress } from './focus.ts'
import type { DateString, PlannerData } from './types.ts'
import { Icon, type IconName } from '../shared/Icon.tsx'
```
A list's area name is worked out only when extras are on, never otherwise:
```tsx
const areaOf = (areaId: string | null): string | undefined => {
  if (!props.data.settings.extras || areaId === null) return undefined
  return props.data.areas.find((a) => a.id === areaId && !a.deleted)?.name
}
```
```tsx
const item = (key: string, href: string, icon: IconName, name: string, isCurrent: boolean, count: number, area?: string) => (
  <li key={key}>
    <a href={href} aria-current={isCurrent ? 'page' : undefined} onClick={() => { if (props.onPick) props.onPick() }}>
      <Icon name={icon} />
      <span className="name">{name}</span>
      {area !== undefined && <span className="area">{area}</span>}
      {count > 0 && <span className="count">{count}</span>}
    </a>
  </li>
)
```
The middle of the nav is exactly:
```tsx
<ul className="views">{/* three item(...) calls */}</ul>
<h2>Lists</h2>
<ul className="lists">{liveLists(props.data).map((list) => item(list.id, …))}</ul>
```
`item` returns the whole `<li>`, so each `<ul>` holds only `<li>` elements (call it directly inside the `<ul>`, never wrap it in another `<li>`).
Links in `more` pass a count of 0, so they show no count.

## Out of scope
Grouping lists under area headings, reordering, collapsing the sidebar.
