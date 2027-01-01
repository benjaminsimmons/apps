import type { JSX, ReactNode } from 'react'
import { Icon } from './Icon.tsx'
import { SyncButton } from './SyncButton.tsx'
import { useSyncStatus } from './syncStatus.ts'

const SAVED_HERE = { saved: 'Saved', saving: 'Saving…', waiting: 'Not saved', failed: 'Not saved' }
const SYNCED = { saved: 'Synced', saving: 'Syncing…', waiting: 'Waiting to sync', failed: 'Not saved' }

/** `waiting`: kept on this device, and still to reach the chosen place. */
export type SaveState = 'saved' | 'saving' | 'waiting' | 'failed'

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
  const { place, syncing, problem } = useSyncStatus()
  const synced = syncing && props.saveState !== 'failed' ? SYNCED.saving : problem !== '' && props.saveState === 'saved' ? 'Not connected' : SYNCED[props.saveState]
  const saved = place === '' ? SAVED_HERE[props.saveState] : synced
  return (
    <header className="topbar">
      <button type="button" className="menu-button" aria-controls={props.controls} aria-expanded={props.menuOpen}
        aria-label={props.menuOpen ? 'Close menu' : 'Open menu'} onClick={props.onMenu}>
        <Icon name={props.menuOpen ? 'close' : 'menu'} />
      </button>
      <a className="brand" href={props.brandHref}>{props.brand}</a>
      {props.children}
      <SyncButton />
      <span className="save-state">{saved}</span>
      <a className="install-link" href="#/install" aria-label="Install this app" title="Install this app"><Icon name="download" /><span>Install</span></a>
      <a className="all-apps" href="#/" aria-label="All apps"><Icon name="apps" /></a>
    </header>
  )
}
