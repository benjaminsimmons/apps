# planner Sidebar.tsx

**File:** `src/planner/Sidebar.tsx`
**Tests:** `tests/planner-Sidebar.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/views.ts`, `src/planner/focus.ts`, `src/shared/router.ts`, `src/shared/records.ts`, `src/shared/Icon.tsx`, `src/planner/RunningPlan.tsx`, `src/planner/useDragOrder.ts`, `src/planner/listColours.ts`, `src/planner/waiting.ts`, `src/planner/SprintPlans.tsx`, `src/planner/useSprintMode.ts`, `src/planner/proposals.ts`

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
  /** Saves a new order for the lists after one is dragged. */
  onOrderLists?: (ids: string[]) => void
  /** Moves a task dragged from a list page onto a list in the menu. */
  onDropTask?: (taskId: string, listId: string) => void
  /** Puts a task dragged from a list page into the Focus plan shown at the top of the menu. */
  onDropPlan?: (taskId: string, planId: string) => void
}

export function Sidebar(props: SidebarProps): JSX.Element
```

## Rules
- **nav**: everything is inside `<nav id="planner-menu" className="sidebar" aria-label="Planner">`.
- **link-shape**: every link in the menu holds, in order: an `<Icon>` (from `Icon.tsx`), then `<span className="name">` with the name, then the area and count spans where the rules below say. Icons: My Day `sun`, Important `star`, Planned `calendar`, each list `list`, Focus plans `target`, Import and export `swap`, Summary `chart`, Change in bulk `wand`, Settings `settings`, Guide `book`, How it works `info`, For AI assistants `sparkle`, All apps `apps`. The icon is hidden from screen readers, so a link's name stays its text (example: My Day with one task reads `My Day1`).
- **list-items**: every link in the three lists sits in its own `<li>`; a `<ul>` holds only `<li>` elements, never a bare `<a>` (screen readers and the accessibility check need this). Every `<li>` holds exactly one link and nothing else: the `<h2>` reading `Lists` sits between `</ul>` of `views` and `<ul className="lists">`, outside both lists, never in an `<li>`.
- **pick**: clicking any link calls `onPick()` when it is given; the link still goes to its address (no `preventDefault`).
- **running-plan**: first, `<RunningPlan data={props.data} today={props.today} onPick={props.onPick} />` (from `RunningPlan.tsx`), which shows the running Focus plan, or nothing (#336 (Planner: the running Focus plan at the top of the side panel)).
- **smart-lists**: then a `<ul className="views">` with links to My Day, Important and Planned. Their `href`s are `routeHash({ app: 'planner', view: 'my-day' })`, `'important'` and `'planned'`. Each link's text is the name, followed by `<span className="count">` with a number only when the number is above 0: My Day counts `openCount(myDayTasks(data, today))`, Important counts `importantTasks(data).length`, Planned counts `plannedTasks(data).length`.
- **lists**: then `<h2>` reading `Lists` and a `<ul className="lists">` with one link per live list (`liveLists(data)`) that is not in an area, `href` `routeHash({ app: 'planner', view: 'list', id: list.id })`, showing the list's name, then the count span for `openCount(listTasks(data, list.id))` when above 0. There is no area span any more: the area's heading says it.
- **area-groups**: when `data.settings.extras` is true, lists whose `areaId` is a live area sit under that area instead ("Allow lists to be grouped for example I may want to have a group called archive where I put this in so they're off the screen but I can restore them into an active group"): for each live area that is not archived and has lists, in `liveAreas(data)` order from `focus.ts` ("Areas for grouping lists should be sortable"; never `data.areas` directly, here or for the archived areas), a `<section className="area-group" aria-labelledby={'group-' + area.id}>` holding `<h3 id={'group-' + area.id}>` with the area's name and its own `<ul className="lists">` of its lists, in `liveLists` order. Then, when any archived area has lists, `<details className="archive">` with `<summary>` reading `Archive` and the same sections for the archived areas; it starts folded. When the extras are off, every live list is in the one `<ul className="lists">`, as before.
- **drag-lists**: when `onOrderLists` is given, each list's `<li>` can be dragged onto another to take its place (#339 (Planner: drag lists into order)): the nav calls `const drag = useDragOrder(liveLists(props.data).map((l) => l.id), (ids) => { props.onOrderLists?.(ids) })` once, unconditionally, and each list's `<li>` gets `{...drag.rowProps(list.id)}` and `className="drop-target"` while `drag.over === list.id && drag.dragging !== list.id`. Without `onOrderLists` the list `<li>`s have no `draggable` and no class. The views and more links are never draggable.
- **current**: the link for the page named by `current` has `aria-current="page"`; no other link has `aria-current`. A list's link is current when `current` is `'list:' + list.id`.
- **drop-task**: a list's `<li>` also takes a task dragged from a list page (#338 (Planner: drag a task onto another list to move it)): its `onDrop` first reads `e.dataTransfer?.getData('application/x-planner-task')`, and when that is not empty and `onDropTask` is given calls `onDropTask(taskId, list.id)`; then it always calls `drag.rowProps(list.id).onDrop(e)`, which clears the highlight. Write it as `{...rowProps, onDrop: (e) => { … } }` on that `<li>`.
- **drop-plan** ("Planner: drag tasks into a Focus plan"): `RunningPlan` at the top of the nav gets `onDropTask={props.onDropPlan}`, so a task dragged onto the Focus plan box goes to `onDropPlan(taskId, planId)`.
- **new-list**: then a `<form className="new-list">` with a visible `<label htmlFor="new-list">` reading `New list`, `<input id="new-list" type="text" autoComplete="off">` and `<button type="submit">` reading `Add list`. Submitting calls `preventDefault()` and `onAddList(text)`; the input is emptied only when that returns true.
- **more-links**: last a `<ul className="more">` with links, in this order: `Focus plans` (view `focus`, only when `data.settings.extras` is true), `Import and export` (`transfer`), `Summary` (`summary`), `Change in bulk` (`bulk`) (Planner: bulk changes by asking Gemini, approved before they run), `Settings` (`settings`), `Guide` (`guide`), `How it works` (`how-it-works`), `For AI assistants` (`for-ai`), and `All apps` with `href` `'#/'`.

- **colour** ("Planner: a colour theme for each list"): each list's link has `data-colour` set to `listColour(list)`, left off when it is null; other links have none.
- **sprint-mode** ("Have a sprint planning mode"): `useSprintMode()` from `./useSprintMode.ts` gives the mode; it counts only with `settings.extras` on. With extras on, the first thing in the menu after the Hide menu button (when there is one) is `<button type="button" className="sprint-toggle" aria-pressed={sprint}>Sprint planning</button>`, which flips it. With the mode on, `SprintPlans` (from `./SprintPlans.tsx`, given `onDropPlan`, `onLeavePlan` and `onPick`) takes the place of everything from the Focus plan box down to the New list form; the links at the bottom stay. The new optional prop `onLeavePlan(taskId)` takes a task off its plan.
- **hide** ("Grid view fills the page from the left, and the left panel can collapse"): with `onHide`, the first thing in the menu is a secondary button "Hide menu", class `panel-hide`, `aria-controls="planner-menu"` and `aria-expanded="true"`, that calls it.
- **waiting** ("Show what Claude is waiting for me to review and approve"): after Planned, a view link "Waiting for Ben" to `#/planner/waiting`, icon `inbox`, current when `current` is `waiting`, counting the open tasks waiting (plans and builds together).
- **proposals** ("Planner: show a notice outside Settings when Claude has proposed a change"): the Settings link counts `liveProposals(data).length` (from `./proposals.ts`) in its count span, followed by `<span className="sr-only">` reading ` proposed change` (one) or ` proposed changes`; while any wait its href is `routeHash({ app: 'planner', view: 'settings', id: 'proposals' })`, otherwise plain `#/planner/settings`. `item` takes the note as an optional last argument.

## Shape
The imports are exactly:
```tsx
import { useState, type JSX } from 'react'
import { routeHash } from '../shared/router.ts'
import { liveLists, myDayTasks, importantTasks, plannedTasks, openCount, listTasks } from './views.ts'
import { RunningPlan } from './RunningPlan.tsx'
import { useDragOrder, type DragRowProps } from './useDragOrder.ts'
import type { DateString, PlannerData } from './types.ts'
import { Icon, type IconName } from '../shared/Icon.tsx'
```
The lists part is exactly this, with `listItem(list)` holding today's per-list code (the count, the drag props and the drop handler that reads `application/x-planner-task`) and returning `item(...)` with `undefined` for the area; there is no `areaOf` any more. Add `import { live } from '../shared/records.ts'` and `Area` and `PlannerList` to the `import type` from `./types.ts`:
```tsx
const extras = props.data.settings.extras
const lists = liveLists(props.data)
const areas = live(props.data.areas)
const inArea = (list: PlannerList) => extras && list.areaId != null && areas.some((a) => a.id === list.areaId)
const group = (area: Area) => {
  const members = lists.filter((l) => l.areaId === area.id)
  if (members.length === 0) return null
  return (
    <section key={area.id} className="area-group" aria-labelledby={'group-' + area.id}>
      <h3 id={'group-' + area.id}>{area.name}</h3>
      <ul className="lists">{members.map(listItem)}</ul>
    </section>
  )
}
const archived = extras ? areas.filter((a) => a.archived === true && lists.some((l) => l.areaId === a.id)) : []
// in the nav, after the views list:
<h2>Lists</h2>
<ul className="lists">{lists.filter((l) => !inArea(l)).map(listItem)}</ul>
{extras && areas.filter((a) => a.archived !== true).map(group)}
{archived.length > 0 && (
  <details className="archive">
    <summary>Archive</summary>
    {archived.map(group)}
  </details>
)}
```
```tsx
const item = (key: string, href: string, icon: IconName, name: string, isCurrent: boolean, count: number, area?: string,
  drag?: DragRowProps, dropTarget?: boolean) => (
  <li key={key} className={dropTarget ? 'drop-target' : undefined} {...drag}>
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
{/* the lists part above */}
```
`item` returns the whole `<li>`, so each `<ul>` holds only `<li>` elements (call it directly inside the `<ul>`, never wrap it in another `<li>`).
Links in `more` pass a count of 0, so they show no count.

## Out of scope
Collapsing the sidebar.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { waitingTasks } from './waiting.ts'

=======
import { waitingTasks } from './waiting.ts'
import { liveProposals } from './proposals.ts'

>>>>>>> REPLACE
<<<<<<< SEARCH
  const [sprintOn, setSprint] = useSprintMode()
  const sprint = extras && sprintOn
=======
  const [sprintOn, setSprint] = useSprintMode()
  // Proposed changes waiting for Accept or Dismiss, counted beside Settings.
  const proposed = liveProposals(props.data).length
  const sprint = extras && sprintOn
>>>>>>> REPLACE
<<<<<<< SEARCH
    drag?: DragRowProps, dropTarget?: boolean, colour?: string | null) => (
=======
    drag?: DragRowProps, dropTarget?: boolean, colour?: string | null, countNote?: string) => (
>>>>>>> REPLACE
<<<<<<< SEARCH
        {count > 0 && <span className="count">{count}</span>}
      </a>
=======
        {count > 0 && <span className="count">{count}</span>}
        {count > 0 && countNote !== undefined && <span className="sr-only">{countNote}</span>}
      </a>
>>>>>>> REPLACE
<<<<<<< SEARCH
          routeHash({ app: 'planner', view: 'settings' }),
=======
          routeHash({ app: 'planner', view: 'settings', id: proposed > 0 ? 'proposals' : null }),
>>>>>>> REPLACE
<<<<<<< SEARCH
          props.current === 'settings',
          0
        )}
=======
          props.current === 'settings',
          proposed,
          undefined, undefined, undefined, undefined,
          proposed === 1 ? ' proposed change' : ' proposed changes'
        )}
>>>>>>> REPLACE
```
