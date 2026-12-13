# shared TopBar.tsx

**File:** `src/shared/TopBar.tsx`
**Tests:** `tests/shared-TopBar.test.tsx`
**Depends on:** `src/shared/Icon.tsx`

## Purpose
The bar across the top of every app: the menu button (on a phone), the app's name, whether changes are saved,
and the way back to all apps. Each app's own top bar passes its name, its link and the id of its menu; the Planner
also puts its search box in the bar's slot. `SaveState` is declared here, once, for every app.

## Interface
```ts
import type { JSX, ReactNode } from 'react'

export type SaveState = 'saved' | 'saving' | 'failed'

export interface TopBarProps {
  menuOpen: boolean
  onMenu: () => void
  saveState: SaveState
  /** The app's name, for example `Menu planner`. */
  brand: string
  /** Where the name links to, for example `#/menu`. */
  brandHref: string
  /** The id of the menu the button opens, for example `menu-nav`. */
  controls: string
  /** Shown between the name and the save state, for example the Planner's search box. */
  children?: ReactNode
}

export function TopBar(props: TopBarProps): JSX.Element
```

## Rules
- **bar**: everything is inside `<header className="topbar">`, in the order of the rules below, exactly as in the Shape.
- **menu-button**: first a `<button type="button" className="menu-button">` with `aria-controls` equal to `controls`, `aria-expanded` equal to `menuOpen`, and `aria-label` `Open menu` when closed or `Close menu` when open, showing `<Icon name="menu" />`, or `<Icon name="close" />` when open. Clicking it calls `onMenu()`.
- **brand**: then `<a className="brand">` with `href` equal to `brandHref`, reading `brand`.
- **slot**: then `children`, when given, straight after the brand link; with no `children` nothing is added.
- **save-state**: then `<span className="save-state">` reading `Saved`, `Saving…` or `Not saved` for `'saved'`, `'saving'` and `'failed'`. It has no `role`.
- **all-apps**: last `<a className="all-apps" href="#/" aria-label="All apps">` showing `<Icon name="apps" />`.

## Shape
The whole file, exactly:
```tsx
import type { JSX, ReactNode } from 'react'
import { Icon } from './Icon.tsx'

export type SaveState = 'saved' | 'saving' | 'failed'

export interface TopBarProps {
  menuOpen: boolean
  onMenu: () => void
  saveState: SaveState
  /** The app's name, for example `Menu planner`. */
  brand: string
  /** Where the name links to, for example `#/menu`. */
  brandHref: string
  /** The id of the menu the button opens, for example `menu-nav`. */
  controls: string
  /** Shown between the name and the save state, for example the Planner's search box. */
  children?: ReactNode
}

export function TopBar(props: TopBarProps): JSX.Element {
  const saved = props.saveState === 'saved' ? 'Saved' : props.saveState === 'saving' ? 'Saving…' : 'Not saved'
  return (
    <header className="topbar">
      <button type="button" className="menu-button" aria-controls={props.controls} aria-expanded={props.menuOpen}
        aria-label={props.menuOpen ? 'Close menu' : 'Open menu'} onClick={props.onMenu}>
        <Icon name={props.menuOpen ? 'close' : 'menu'} />
      </button>
      <a className="brand" href={props.brandHref}>{props.brand}</a>
      {props.children}
      <span className="save-state">{saved}</span>
      <a className="all-apps" href="#/" aria-label="All apps"><Icon name="apps" /></a>
    </header>
  )
}
```

## Out of scope
Opening the menu (each app keeps that state), searching (the Planner's own bar does that), the stylesheet.
