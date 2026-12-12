import type { JSX } from 'react'
import { Icon } from '../shared/Icon.tsx'
import type { SaveState } from './useMenu.ts'

export interface MenuTopBarProps {
  menuOpen: boolean
  onMenu: () => void
  saveState: SaveState
}

export function MenuTopBar(props: MenuTopBarProps): JSX.Element {
  const saved = props.saveState === 'saved' ? 'Saved' : props.saveState === 'saving' ? 'Saving…' : 'Not saved'
  return (
    <header className="topbar">
      <button type="button" className="menu-button" aria-controls="menu-nav" aria-expanded={props.menuOpen}
        aria-label={props.menuOpen ? 'Close menu' : 'Open menu'} onClick={props.onMenu}>
        <Icon name={props.menuOpen ? 'close' : 'menu'} />
      </button>
      <a className="brand" href="#/menu">Menu planner</a>
      <span className="save-state">{saved}</span>
      <a className="all-apps" href="#/" aria-label="All apps"><Icon name="apps" /></a>
    </header>
  )
}
