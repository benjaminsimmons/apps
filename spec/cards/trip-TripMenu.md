# trip TripMenu.tsx

**File:** `src/trip/TripMenu.tsx`
**Tests:** `tests/trip-TripMenu.test.tsx`
**Depends on:** `src/shared/Icon.tsx`, `src/shared/router.ts`, `src/trip/types.ts`, `src/trip/views.ts`

## Purpose
The Trip planner's side menu: every trip with how long until it starts, a link to make a new trip, and the
other pages. On a phone it slides in as a drawer, the same as the Planner's.

## Interface
```ts
import type { JSX } from 'react'
import type { DateString, TripData } from './types.ts'

export interface TripMenuProps {
  data: TripData
  today: DateString
  /** Which page is shown: 'trip:' + a trip id, 'new', 'transfer', 'settings', 'guide' or 'how-it-works'. */
  current: string
  /** Called when any link is clicked, so the phone drawer can close. */
  onPick?: () => void
}

export function shortCountdown(start: DateString, end: DateString, today: DateString): string
export function TripMenu(props: TripMenuProps): JSX.Element
```

## Rules
- **nav**: everything is inside `<nav id="trip-menu" className="sidebar" aria-label="Trip planner">`.
- **short-countdown**: `shortCountdown(start, end, today)` is `daysBetween(today, start) + 'd'` before the trip (example `'12d'`), `'Now'` from `start` to `end`, and `'Done'` after `end`.
- **trips**: first `<h2>` reading `Trips`, then `<ul className="lists">` with one `<li>` per trip in `liveTrips(data)` order, each holding one link to `routeHash({ app: 'trip', view: 'trip', id: trip.id })` with `<Icon name="calendar" />`, `<span className="name">` with the trip's name, and `<span className="count">` with `shortCountdown(trip.start, trip.end, today)`. With no trips, the `<ul>` holds nothing and no message.
- **new-trip**: then `<ul className="views">` with one `<li>` holding a link `New trip` to `routeHash({ app: 'trip', view: 'new' })`, icon `plus`.
- **more-links**: last `<ul className="more">` with links, in this order: `Import and export` (view `transfer`, icon `swap`), `Settings` (`settings`, icon `settings`), `Guide` (`guide`, icon `book`), `How it works` (`how-it-works`, icon `info`), and `All apps` (`href` `'#/'`, icon `apps`).
- **link-shape**: every link holds an `<Icon>`, then `<span className="name">` with its name, then the count span for trips only. Every link sits in its own `<li>`; each `<ul>` holds only `<li>` elements.
- **current**: the link for the page named by `current` has `aria-current="page"`; no other link does. A trip's link is current when `current` is `'trip:' + trip.id`.
- **pick**: clicking any link calls `onPick()` when it is given, and still follows the link.

## Shape
```tsx
const item = (key: string, href: string, icon: IconName, name: string, isCurrent: boolean, count?: string) => (
  <li key={key}>
    <a href={href} aria-current={isCurrent ? 'page' : undefined} onClick={() => { if (props.onPick) props.onPick() }}>
      <Icon name={icon} />
      <span className="name">{name}</span>
      {count !== undefined && <span className="count">{count}</span>}
    </a>
  </li>
)
return (
  <nav id="trip-menu" className="sidebar" aria-label="Trip planner">
    <h2>Trips</h2>
    <ul className="lists">{liveTrips(props.data).map((t) => item(t.id, routeHash({ app: 'trip', view: 'trip', id: t.id }), 'calendar', t.name,
      props.current === 'trip:' + t.id, shortCountdown(t.start, t.end, props.today)))}</ul>
    <ul className="views">{item('new', routeHash({ app: 'trip', view: 'new' }), 'plus', 'New trip', props.current === 'new')}</ul>
    <ul className="more">{/* the five item(...) calls of more-links */}</ul>
  </nav>
)
```
`IconName` is imported as a type from `../shared/Icon.tsx`.

## Out of scope
Opening and closing the drawer (the page does that).
