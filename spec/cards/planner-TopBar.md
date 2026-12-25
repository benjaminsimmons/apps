# planner TopBar.tsx

**File:** `src/planner/TopBar.tsx`
**Tests:** `tests/planner-TopBar.test.tsx`, `tests/planner-TopBar-advanced.test.tsx`
**Depends on:** `src/shared/TopBar.tsx`, `src/shared/Icon.tsx`

## Purpose
The slim bar along the top of Planner (see `spec/design/DESIGN.md`, Top bar): the menu button that opens the menu on
a phone, the app's name, a search box with an Advanced button beside it, a Refresh button, whether changes are saved, and a link back to all apps.
The stylesheet hides the menu button on a computer and the name and save status on a phone.
The bar itself is the shared `TopBar` in `src/shared/TopBar.tsx`; this file gives it the Planner's name, link and
menu id, and puts the search box in the shared bar's slot.

## Interface
```ts
import type { JSX } from 'react'
import type { SaveState } from '../shared/TopBar.tsx'

export interface TopBarProps {
  menuOpen: boolean
  onMenu: () => void
  saveState: SaveState
  /** The search being shown, or '' when none. The box starts with this text. */
  query: string
  onSearch: (query: string) => void
  /** Opens Advanced search with the box's text; the Advanced button shows only when this is given. */
  onAdvanced?: (query: string) => void
  /** Reads the saved file again now; resolves to a short note such as `Updated`. */
  onRefresh: () => Promise<string>
}

export function TopBar(props: TopBarProps): JSX.Element
```

## Rules
- **bar**: it renders the shared `TopBar` with the search form as its children, exactly as in the Shape, so everything is inside `<header className="topbar">`, in the order of the rules below.
- **menu-button**: first a `<button type="button" className="menu-button">` with `aria-controls="planner-menu"`, `aria-expanded` equal to `menuOpen`, and `aria-label` `Open menu` when the menu is closed or `Close menu` when it is open. It shows `<Icon name="menu" />`, or `<Icon name="close" />` when open. Clicking it calls `onMenu()`.
- **brand**: then `<a className="brand" href="#/planner/my-day">` reading `Planner`.
- **search**: then `<form role="search" className="search">` holding `<label htmlFor="search" className="sr-only">` reading `Search tasks`, `<Icon name="search" />`, and `<input id="search" type="search" autoComplete="off" placeholder="Search tasks">` whose starting text is `query`. Submitting calls `event.preventDefault()` and then `onSearch` with the box's text exactly as typed. No `required` attribute.
- **advanced** ("Filtering and searching should be combined and available on each list and an easy way to do advanced searching called rather than pressing enter in search box"): when `onAdvanced` is given, the form's last child, straight after the input, is `<button type="button" className="secondary advanced-open" aria-label="Advanced search">` reading `Advanced`. Clicking it calls `onAdvanced` with the box's text exactly as typed, and does not submit the form, so `onSearch` is not called. Without `onAdvanced` there is no such button. The button is inside the form, so the header's own children do not change.
- **refresh**: then `<button type="button" className="refresh">` reading `Refresh`. Clicking it disables the button and empties the note, calls `onRefresh()`, and when that resolves enables the button again and shows the text it resolved to in the note; the note is emptied 4 seconds later (`window.setTimeout`, 4000).
- **refresh-note**: then `<span className="refresh-note" role="status">` holding the note, empty when there is none.
- **save-state**: then `<span className="save-state">` reading `Saved` when `saveState` is `'saved'`, `Saving…` when `'saving'`, and `Not saved` when `'failed'`. It has no `role`.
- **all-apps**: last `<a className="all-apps" href="#/" aria-label="All apps">` showing `<Icon name="apps" />`.

## Shape
The whole file, exactly:
```tsx
import { useState, type FormEvent, type JSX } from 'react'
import { Icon } from '../shared/Icon.tsx'
import { TopBar as SharedTopBar, type SaveState } from '../shared/TopBar.tsx'

export interface TopBarProps {
  menuOpen: boolean
  onMenu: () => void
  saveState: SaveState
  /** The search being shown, or '' when none. The box starts with this text. */
  query: string
  onSearch: (query: string) => void
  /** Opens Advanced search with the box's text; the Advanced button shows only when this is given. */
  onAdvanced?: (query: string) => void
  /** Reads the saved file again now; resolves to a short note such as `Updated`. */
  onRefresh: () => Promise<string>
}

export function TopBar(props: TopBarProps): JSX.Element {
  const { onAdvanced } = props
  const [text, setText] = useState(props.query)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [seen, setSeen] = useState(props.query)
  if (props.query !== seen) {
    setSeen(props.query)
    setText(props.query)
  }
  const submit = (event: FormEvent) => { event.preventDefault(); props.onSearch(text) }
  const refresh = () => {
    setBusy(true)
    setNote('')
    props.onRefresh().then((said) => {
      setBusy(false)
      setNote(said)
      window.setTimeout(() => setNote(''), 4000)
    })
  }
  return (
    <SharedTopBar menuOpen={props.menuOpen} onMenu={props.onMenu} saveState={props.saveState}
      brand="Planner" brandHref="#/planner/my-day" controls="planner-menu">
      <form role="search" className="search" onSubmit={submit}>
        <label htmlFor="search" className="sr-only">Search tasks</label>
        <Icon name="search" />
        <input id="search" type="search" autoComplete="off" placeholder="Search tasks" value={text} onChange={(e) => setText(e.target.value)} />
        {onAdvanced !== undefined && (
          <button type="button" className="secondary advanced-open" aria-label="Advanced search" onClick={() => onAdvanced(text)}>Advanced</button>
        )}
      </form>
      <button type="button" className="refresh" onClick={refresh} disabled={busy}>Refresh</button>
      <span className="refresh-note" role="status">{note}</span>
    </SharedTopBar>
  )
}
```
The shared bar is imported as `SharedTopBar` because this file's own component is also called `TopBar`.
The parent gives the bar no `key`: it is never rebuilt when the query changes, so the search box keeps the keyboard focus after a search. The box starts with `query`, and whenever `query` changes from outside (Back, Forward, a menu link) the box is set to the new `query` during render, as in the Shape, so it never keeps old text; typing does not change `query`, so it never overwrites what is being typed.

## Out of scope
Searching itself and opening Advanced search (Planner does both), opening the menu (Planner keeps that state), the stylesheet.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
  onSearch: (query: string) => void
  /** Reads the saved file again now; resolves to a short note such as `Updated`. */
=======
  onSearch: (query: string) => void
  /** Opens Advanced search with the box's text; the Advanced button shows only when this is given. */
  onAdvanced?: (query: string) => void
  /** Reads the saved file again now; resolves to a short note such as `Updated`. */
>>>>>>> REPLACE
<<<<<<< SEARCH
export function TopBar(props: TopBarProps): JSX.Element {
  const [text, setText] = useState(props.query)
=======
export function TopBar(props: TopBarProps): JSX.Element {
  const { onAdvanced } = props
  const [text, setText] = useState(props.query)
>>>>>>> REPLACE
<<<<<<< SEARCH
        <input id="search" type="search" autoComplete="off" placeholder="Search tasks" value={text} onChange={(e) => setText(e.target.value)} />
      </form>
=======
        <input id="search" type="search" autoComplete="off" placeholder="Search tasks" value={text} onChange={(e) => setText(e.target.value)} />
        {onAdvanced !== undefined && (
          <button type="button" className="secondary advanced-open" aria-label="Advanced search" onClick={() => onAdvanced(text)}>Advanced</button>
        )}
      </form>
>>>>>>> REPLACE
```
