import { useEffect, useState } from 'react'
import type { JSX } from 'react'
import { EDITION } from './shared/edition.ts'
import { onUpdateReady, reloadToUpdate, updateReady, UPDATE_READY } from './shared/pwaUpdate.ts'
import { FOLDER_REOPEN } from './shared/savedFolder.ts'
import { DRIVE_RECONNECT, ONEDRIVE_RECONNECT } from './appConfig.ts'

export interface AppNoticesProps {
  reconnect: boolean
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

/** The lines above every page: the test version's banner, and what needs doing about saving or a new version. */
export function AppNotices(props: AppNoticesProps): JSX.Element {
  const [updateWaiting, setUpdateWaiting] = useState(updateReady)
  useEffect(() => onUpdateReady(() => setUpdateWaiting(true)), [])
  return (
    <>
      {EDITION.test && <p className="edition-banner">Test version. What you save here is kept apart from the main version.</p>}
      {props.reconnect && (
        <div role="alert" className="notice">
          <p>{DRIVE_RECONNECT}</p>
          <button type="button" onClick={props.onUseDrive}>Reconnect Google Drive</button>
        </div>
      )}
      {props.oneDriveReconnect && props.onUseOneDrive !== null && (
        <div role="alert" className="notice">
          <p>{ONEDRIVE_RECONNECT}</p>
          <button type="button" onClick={props.onUseOneDrive}>Reconnect OneDrive</button>
        </div>
      )}
      {props.folderAsk && (
        <div role="alert" className="notice">
          <p>{FOLDER_REOPEN}</p>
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
