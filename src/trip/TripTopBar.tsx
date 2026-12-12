import type { JSX } from 'react'
import { TopBar, type SaveState } from '../shared/TopBar.tsx'

export interface TripTopBarProps {
  menuOpen: boolean
  onMenu: () => void
  saveState: SaveState
}

export function TripTopBar(props: TripTopBarProps): JSX.Element {
  return <TopBar menuOpen={props.menuOpen} onMenu={props.onMenu} saveState={props.saveState} brand="Trip planner" brandHref="#/trip" controls="trip-menu" />
}
