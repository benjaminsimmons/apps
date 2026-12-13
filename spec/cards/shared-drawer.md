# shared drawer.ts

**File:** `src/shared/drawer.ts`
**Tests:** `tests/shared-drawer.test.tsx`
**Depends on:** `src/shared/router.ts`

## Purpose
The side menu's open and closed state, shared by the four apps' pages (Planner, Trip planner, Menu planner,
Exercise planner), so the menu behaves the same everywhere and is fixed in one place. Part of #255 (Restyle the
apps with Tailwind: top bar, side menu, dark mode, less scrolling): it fixes the code review's menu findings (the
menu staying open after Back, Escape leaving the keyboard on a hidden link, Escape not working when the keyboard
is outside the page).

## Interface
```ts
import type { Route } from './router.ts'

export const WIDE = '(min-width: 48rem)'

export interface Drawer {
  open: boolean
  /** The menu button: opens the menu, or closes it when open. */
  toggle: () => void
  /** Closes the menu and leaves the keyboard where it is (a menu link was picked, a search was made). */
  close: () => void
  /** Closes the menu and puts the keyboard on the menu button (Escape, or a tap on the backdrop). */
  dismiss: () => void
}

/** `controls` is the id of the app's menu, which the menu button names in its `aria-controls`. */
export function useDrawer(route: Route, controls: string): Drawer
```

## Rules
- **closed**: the menu starts closed; `toggle` opens it and, pressed again, closes it; `close` closes it.
- **route**: whenever `routeHash(route)` changes, the menu closes, so Back, Forward and any link close it. This is done during render with a remembered key (as in the Shape), not in an effect.
- **dismiss**: `dismiss` closes the menu and focuses the element whose `aria-controls` is `controls`, when there is one.
- **wide**: at least `48rem` wide (`window.matchMedia(WIDE)`) the menu is always shown on the left, so the drawer never counts as open there: `toggle` does not open it when the window is already that wide, and while it is open a `change` listener closes it when the window becomes that wide (no `setState` directly in an effect's body). This keeps the page from being left inert on a computer. Where `window.matchMedia` does not exist, both checks are skipped.
- **escape**: while the menu is open, a `keydown` listener on `document` calls `dismiss` when the key is `Escape`; it is removed when the menu closes or the page goes, so Escape does nothing while the menu is closed.

## Shape
The whole file, exactly:
```ts
import { useCallback, useEffect, useState } from 'react'
import { routeHash, type Route } from './router.ts'

/** From this width the menu is always shown on the left (Tailwind's `md`). */
export const WIDE = '(min-width: 48rem)'

export interface Drawer {
  open: boolean
  /** The menu button: opens the menu, or closes it when open. */
  toggle: () => void
  /** Closes the menu and leaves the keyboard where it is (a menu link was picked, a search was made). */
  close: () => void
  /** Closes the menu and puts the keyboard on the menu button (Escape, or a tap on the backdrop). */
  dismiss: () => void
}

/** `controls` is the id of the app's menu, which the menu button names in its `aria-controls`. */
export function useDrawer(route: Route, controls: string): Drawer {
  const [open, setOpen] = useState(false)
  const key = routeHash(route)
  const [seen, setSeen] = useState(key)
  if (key !== seen) {
    setSeen(key)
    setOpen(false)
  }

  const dismiss = useCallback(() => {
    setOpen(false)
    document.querySelector<HTMLElement>(`[aria-controls="${controls}"]`)?.focus()
  }, [controls])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') dismiss() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, dismiss])

  useEffect(() => {
    if (!open || typeof window.matchMedia !== 'function') return
    const wide = window.matchMedia(WIDE)
    const onChange = (event: MediaQueryListEvent) => { if (event.matches) setOpen(false) }
    wide.addEventListener('change', onChange)
    return () => wide.removeEventListener('change', onChange)
  }, [open])

  const isWide = () => typeof window.matchMedia === 'function' && window.matchMedia(WIDE).matches
  return { open, toggle: () => setOpen(!open && !isWide()), close: () => setOpen(false), dismiss }
}
```

## Out of scope
The menu's look and the slide (the stylesheet), keeping Tab inside the open menu (each page marks its `main` inert while the menu is open).
