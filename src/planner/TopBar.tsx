import { useState } from 'react'
import type { JSX, FormEvent } from 'react'
import type { SaveState } from './usePlanner.ts'
import { Icon } from '../shared/Icon.tsx'

export interface TopBarProps {
  menuOpen: boolean
  onMenu: () => void
  saveState: SaveState
  /** The search being shown, or '' when none. The box starts with this text. */
  query: string
  onSearch: (query: string) => void
}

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
