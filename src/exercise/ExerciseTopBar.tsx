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
