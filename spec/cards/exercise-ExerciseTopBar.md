# exercise ExerciseTopBar.tsx

**File:** `src/exercise/ExerciseTopBar.tsx`
**Tests:** `tests/exercise-ExerciseTopBar.test.tsx`
**Depends on:** `src/shared/Icon.tsx`, `src/exercise/useExercise.ts`

## Purpose
The bar across the top of the Exercise planner: the menu button (on a phone), the app's name, whether changes are
saved, and the way back to all apps. It is the Trip and Menu planners' bar with the Exercise planner's name.

## Interface
```ts
import type { JSX } from 'react'
import type { SaveState } from './useExercise.ts'

export interface ExerciseTopBarProps {
  menuOpen: boolean
  onMenu: () => void
  saveState: SaveState
}

export function ExerciseTopBar(props: ExerciseTopBarProps): JSX.Element
```

## Rules
- **bar**: everything is inside `<header className="topbar">`, in the order of the rules below, exactly as in the Shape.
- **menu-button**: first a `<button type="button" className="menu-button">` with `aria-controls="exercise-nav"`, `aria-expanded` equal to `menuOpen`, and `aria-label` `Open menu` when closed or `Close menu` when open, showing `<Icon name="menu" />`, or `<Icon name="close" />` when open. Clicking it calls `onMenu()`.
- **brand**: then `<a className="brand" href="#/exercise">` reading `Exercise planner`.
- **save-state**: then `<span className="save-state">` reading `Saved`, `Saving…` or `Not saved` for `'saved'`, `'saving'` and `'failed'`.
- **all-apps**: last `<a className="all-apps" href="#/" aria-label="All apps">` showing `<Icon name="apps" />`.

## Shape
```tsx
import type { JSX } from 'react'
import { Icon } from '../shared/Icon.tsx'
import type { SaveState } from './useExercise.ts'

export function ExerciseTopBar(props: ExerciseTopBarProps): JSX.Element {
  const saved = props.saveState === 'saved' ? 'Saved' : props.saveState === 'saving' ? 'Saving…' : 'Not saved'
  return (
    <header className="topbar">
      <button type="button" className="menu-button" aria-controls="exercise-nav" aria-expanded={props.menuOpen}
        aria-label={props.menuOpen ? 'Close menu' : 'Open menu'} onClick={props.onMenu}>
        <Icon name={props.menuOpen ? 'close' : 'menu'} />
      </button>
      <a className="brand" href="#/exercise">Exercise planner</a>
      <span className="save-state">{saved}</span>
      <a className="all-apps" href="#/" aria-label="All apps"><Icon name="apps" /></a>
    </header>
  )
}
```

## Out of scope
Opening the menu (the page keeps that state).
