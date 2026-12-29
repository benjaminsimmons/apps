import { useContext, type JSX } from 'react'
import { OneDriveChoiceContext } from './oneDriveChoice.ts'

export interface StoreChoicesProps {
  /** The app's things, plural and in lower case, for example `tasks`. */
  things: string
  storeLabel: string
  canUseFolder: boolean
  onUseBrowser: () => void
  onUseFolder: () => void
  /** Null when Google Drive cannot be used; the button is then hidden. */
  onUseDrive: (() => void) | null
}

/** Where things are saved and the choices, shared by every Settings page. */
export function StoreChoices(props: StoreChoicesProps): JSX.Element {
  const onUseOneDrive = useContext(OneDriveChoiceContext)
  const t = props.things
  return (
    <>
      <p>Saved in: <strong>{props.storeLabel}</strong></p>
      <p>{'This browser keeps ' + t + ' on this device only. A folder you choose can be inside OneDrive, Dropbox or Google Drive for desktop, so your ' + t + ' sync to your other computers. The folder is remembered, so you choose it once. If the browser needs your OK to open it again, press Open the folder in the notice at the top. Google Drive keeps them in your own Drive, so your phone and your computers share them. With a folder or Google Drive, each device also keeps its own copy, so the app works with no internet and syncs when it is back. This choice is for all the apps.'}</p>
      {onUseOneDrive !== null && <p>{"OneDrive keeps them in the apps' own folder in your OneDrive, so your iPhone and your computers share them. You sign in with your Microsoft account."}</p>}
      {!props.canUseFolder && <p>{'This browser cannot use a folder, as on an iPhone or iPad. To keep a copy of your ' + t + ' in the Files app, press Download backup on Import and export: it goes to Downloads in Files, and from there you can move it to On My iPhone or OneDrive. Restore a backup there brings it back.'}</p>}
      <div className="choices">
        <button type="button" onClick={props.onUseBrowser}>Keep in this browser</button>
        {props.canUseFolder && <button type="button" onClick={props.onUseFolder}>Use a folder</button>}
        {props.onUseDrive !== null && <button type="button" onClick={props.onUseDrive}>Use Google Drive</button>}
        {onUseOneDrive !== null && <button type="button" onClick={onUseOneDrive}>Use OneDrive</button>}
      </div>
    </>
  )
}
