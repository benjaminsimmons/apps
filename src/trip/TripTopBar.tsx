import type { JSX } from 'react'
import { Icon } from '../shared/Icon.tsx'
import type { SaveState } from './useTrips.ts'

export interface TripTopBarProps {
  menuOpen: boolean
  onMenu: () => void
  saveState: SaveState
}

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
