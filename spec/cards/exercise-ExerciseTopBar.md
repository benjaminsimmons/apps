# exercise ExerciseTopBar.tsx

**File:** `src/exercise/ExerciseTopBar.tsx`
**Tests:** `tests/exercise-ExerciseTopBar.test.tsx`
**Depends on:** `src/shared/TopBar.tsx`

## Purpose
The bar across the top of the Exercise planner: the menu button (on a phone), the app's name, whether changes are
saved, and the way back to all apps. The bar itself is the shared `TopBar` in `src/shared/TopBar.tsx`; this file
only gives it the Exercise planner's name, link and menu id, exactly as the Menu planner's `MenuTopBar` does.

## Interface
```ts
import type { JSX } from 'react'
import type { SaveState } from '../shared/TopBar.tsx'

export interface ExerciseTopBarProps {
  menuOpen: boolean
  onMenu: () => void
  saveState: SaveState
}

export function ExerciseTopBar(props: ExerciseTopBarProps): JSX.Element
```

## Rules
- **bar**: it renders the shared `TopBar` and nothing else, exactly as in the Shape, so everything is inside `<header className="topbar">` in the order of the rules below.
- **menu-button**: first the menu button, with `aria-controls="exercise-nav"`, `aria-expanded` equal to `menuOpen`, and `aria-label` `Open menu` when closed or `Close menu` when open. Clicking it calls `onMenu()`.
- **brand**: then `<a className="brand" href="#/exercise">` reading `Exercise planner`.
- **save-state**: then `<span className="save-state">` reading `Saved`, `Saving…` or `Not saved` for `'saved'`, `'saving'` and `'failed'`.
- **all-apps**: last `<a className="all-apps" href="#/" aria-label="All apps">`.

## Shape
The whole file, exactly:
```tsx
import type { JSX } from 'react'
import { TopBar, type SaveState } from '../shared/TopBar.tsx'

export interface ExerciseTopBarProps {
  menuOpen: boolean
  onMenu: () => void
  saveState: SaveState
}

export function ExerciseTopBar(props: ExerciseTopBarProps): JSX.Element {
  return <TopBar menuOpen={props.menuOpen} onMenu={props.onMenu} saveState={props.saveState} brand="Exercise planner" brandHref="#/exercise" controls="exercise-nav" />
}
```

## Out of scope
Opening the menu (the page keeps that state), the bar's markup (the shared `TopBar` has it).
