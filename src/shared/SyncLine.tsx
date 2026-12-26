import type { JSX } from 'react'
import { useSyncStatus } from './syncStatus.ts'

export interface SyncLineProps {
  /** True while another notice already asks the person to sign in or open the folder. */
  asked: boolean
}

/** The line along the bottom of every page while the chosen place cannot be reached, saying where the changes are. */
export function SyncLine({ asked }: SyncLineProps): JSX.Element | null {
  const { place, problem, waiting } = useSyncStatus()
  if (place === '' || problem === '') return null
  if (problem === 'offline') {
    return <p role="status" className="sync-line">{'No internet connection. Your changes are saved on this device and sync to ' + place + ' when you are back online.'}</p>
  }
  if (asked) return null
  return (
    <p role="status" className="sync-line">
      {waiting
        ? 'Your latest changes are saved on this device but have not reached ' + place + ' yet. The app tries again every minute.'
        : 'The app could not reach ' + place + ', so changes from your other devices may be missing. It tries again every minute.'}
    </p>
  )
}
