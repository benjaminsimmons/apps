# trip TripTopBar.tsx

**File:** `src/trip/TripTopBar.tsx`
**Tests:** `tests/trip-TripTopBar.test.tsx`
**Depends on:** `src/shared/Icon.tsx`, `src/trip/useTrips.ts`

## Purpose
The bar across the top of the Trip planner: the menu button (on a phone), the app's name, whether changes are
saved, and the way back to all apps. It looks the same as the Planner's bar, without the search.

## Interface
```ts
import type { JSX } from 'react'
import type { SaveState } from './useTrips.ts'

export interface TripTopBarProps {
  menuOpen: boolean
  onMenu: () => void
  saveState: SaveState
}

export function TripTopBar(props: TripTopBarProps): JSX.Element
```

## Rules
- **bar**: everything is inside `<header className="topbar">`, in the order of the rules below.
- **menu-button**: first a `<button type="button" className="menu-button">` with `aria-controls="trip-menu"`, `aria-expanded` equal to `menuOpen`, and `aria-label` `Open menu` when closed or `Close menu` when open, showing `<Icon name="menu" />`, or `<Icon name="close" />` when open. Clicking it calls `onMenu()`.
- **brand**: then `<a className="brand" href="#/trip">` reading `Trip planner`.
- **save-state**: then `<span className="save-state">` reading `Saved`, `Saving…` or `Not saved` for `'saved'`, `'saving'` and `'failed'`.
- **all-apps**: last `<a className="all-apps" href="#/" aria-label="All apps">` showing `<Icon name="apps" />`.

## Shape
```tsx
export function TripTopBar(props: TripTopBarProps): JSX.Element {
  const saved = props.saveState === 'saved' ? 'Saved' : props.saveState === 'saving' ? 'Saving…' : 'Not saved'
  return (
    <header className="topbar">
      <button type="button" className="menu-button" aria-controls="trip-menu" aria-expanded={props.menuOpen}
        aria-label={props.menuOpen ? 'Close menu' : 'Open menu'} onClick={props.onMenu}>
        <Icon name={props.menuOpen ? 'close' : 'menu'} />
      </button>
      <a className="brand" href="#/trip">Trip planner</a>
      <span className="save-state">{saved}</span>
      <a className="all-apps" href="#/" aria-label="All apps"><Icon name="apps" /></a>
    </header>
  )
}
```

## Out of scope
Opening the menu (the page keeps that state).
