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
