# planner TopBar.tsx

**File:** `src/planner/TopBar.tsx`
**Tests:** `tests/planner-TopBar.test.tsx`
**Depends on:** `src/planner/usePlanner.ts`, `src/shared/Icon.tsx`

## Purpose
The slim bar along the top of Planner (see `spec/design/DESIGN.md`, Top bar): the menu button that opens the menu on
a phone, the app's name, a search box, whether changes are saved, and a link back to all apps.
The stylesheet hides the menu button on a computer and the name and save status on a phone.

## Interface
```ts
import type { JSX } from 'react'
import type { SaveState } from './usePlanner.ts'

export interface TopBarProps {
  menuOpen: boolean
  onMenu: () => void
  saveState: SaveState
  /** The search being shown, or '' when none. The box starts with this text. */
  query: string
  onSearch: (query: string) => void
}

export function TopBar(props: TopBarProps): JSX.Element
```

## Rules
- **bar**: everything is inside `<header className="topbar">`, in the order of the rules below.
- **menu-button**: first a `<button type="button" className="menu-button">` with `aria-controls="planner-menu"`, `aria-expanded` equal to `menuOpen`, and `aria-label` `Open menu` when the menu is closed or `Close menu` when it is open. It shows `<Icon name="menu" />`, or `<Icon name="close" />` when open. Clicking it calls `onMenu()`.
- **brand**: then `<a className="brand" href="#/planner/my-day">` reading `Planner`.
- **search**: then `<form role="search" className="search">` holding `<label htmlFor="search" className="sr-only">` reading `Search tasks`, `<Icon name="search" />`, and `<input id="search" type="search" autoComplete="off" placeholder="Search tasks">` whose starting text is `query`. Submitting calls `event.preventDefault()` and then `onSearch` with the box's text exactly as typed. No `required` attribute.
- **save-state**: then `<span className="save-state">` reading `Saved` when `saveState` is `'saved'`, `Saving…` when `'saving'`, and `Not saved` when `'failed'`. It has no `role`.
- **all-apps**: last `<a className="all-apps" href="#/" aria-label="All apps">` showing `<Icon name="apps" />`.

## Shape
```tsx
export function TopBar(props: TopBarProps): JSX.Element {
  const [text, setText] = useState(props.query)
  const submit = (event: FormEvent) => { event.preventDefault(); props.onSearch(text) }
  const saved = props.saveState === 'saved' ? 'Saved' : props.saveState === 'saving' ? 'Saving…' : 'Not saved'
  return (
    <header className="topbar">
      <button type="button" className="menu-button" aria-controls="planner-menu" aria-expanded={props.menuOpen}
        aria-label={props.menuOpen ? 'Close menu' : 'Open menu'} onClick={props.onMenu}>
        <Icon name={props.menuOpen ? 'close' : 'menu'} />
      </button>
      <a className="brand" href="#/planner/my-day">Planner</a>
      <form role="search" className="search" onSubmit={submit}>
        <label htmlFor="search" className="sr-only">Search tasks</label>
        <Icon name="search" />
        <input id="search" type="search" autoComplete="off" placeholder="Search tasks" value={text} onChange={(e) => setText(e.target.value)} />
      </form>
      <span className="save-state">{saved}</span>
      <a className="all-apps" href="#/" aria-label="All apps"><Icon name="apps" /></a>
    </header>
  )
}
```
The parent gives the bar no `key`: it is never rebuilt when the query changes, so the search box keeps the keyboard focus after a search. The box's starting text comes from `query` only when the bar first appears.

## Out of scope
Searching itself (Planner does that), opening the menu (Planner keeps that state), the stylesheet.
