import { useEffect, useState } from 'react'
import type { JSX } from 'react'
import { EDITION } from './shared/edition.ts'
import { onUpdateReady, reloadToUpdate, updateReady, UPDATE_READY } from './shared/pwaUpdate.ts'
import { FOLDER_REOPEN } from './shared/savedFolder.ts'
import { useSyncStatus } from './shared/syncStatus.ts'
import { DRIVE_RECONNECT, DRIVE_RENEWING, ONEDRIVE_RECONNECT } from './appConfig.ts'

export interface AppNoticesProps {
  reconnect: boolean
  /** True while the app renews the Drive sign-in by itself; Reconnect Google Drive then waits. */
  renewing?: boolean
  oneDriveReconnect: boolean
  folderAsk: boolean
  /** A line to show once, or `''`. */
  notice: string
  onUseDrive: () => void
  /** Null when OneDrive is not set up; its notice then never shows. */
  onUseOneDrive: (() => void) | null
  onOpenFolder: () => void
  onDismiss: () => void
}

/** Added to a notice asking to sign in or open the folder while changes wait. */
export const KEPT_HERE = ' Until then, your changes are saved on this device.'

/** The lines above every page: the test version's banner, and what needs doing about saving or a new version. */
export function AppNotices(props: AppNoticesProps): JSX.Element {
  const [updateWaiting, setUpdateWaiting] = useState(updateReady)
  const { waiting, problem } = useSyncStatus()
  // Signing in needs the internet, so with none the line about it says enough.
  const offline = problem === 'offline'
  const kept = waiting ? KEPT_HERE : ''
  useEffect(() => onUpdateReady(() => setUpdateWaiting(true)), [])
  return (
    <>
      {EDITION.test && <p className="edition-banner">Test version. What you save here is kept apart from the main version.</p>}
      {props.renewing === true && <div role="status" className="notice"><p>{DRIVE_RENEWING}</p></div>}
      {props.reconnect && props.renewing !== true && !offline && (
        <div role="alert" className="notice">
          <p>{DRIVE_RECONNECT + kept}</p>
          <button type="button" onClick={props.onUseDrive}>Reconnect Google Drive</button>
        </div>
      )}
      {props.oneDriveReconnect && !offline && props.onUseOneDrive !== null && (
        <div role="alert" className="notice">
          <p>{ONEDRIVE_RECONNECT + kept}</p>
          <button type="button" onClick={props.onUseOneDrive}>Reconnect OneDrive</button>
        </div>
      )}
      {props.folderAsk && (
        <div role="alert" className="notice">
          <p>{FOLDER_REOPEN + kept}</p>
          <button type="button" onClick={props.onOpenFolder}>Open the folder</button>
        </div>
      )}
      {updateWaiting && (
        <div role="status" className="notice">
          <p>{UPDATE_READY}</p>
          <button type="button" onClick={reloadToUpdate}>Reload</button>
        </div>
      )}
      {props.notice !== '' && (
        <div role="status" className="notice">
          <p>{props.notice}</p>
          <button type="button" onClick={() => { props.onDismiss(); document.getElementById('main')?.focus() }}>Dismiss</button>
        </div>
      )}
    </>
  )
}
