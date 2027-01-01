import { useContext, type JSX } from 'react'
import { OneDriveChoiceContext } from './oneDriveChoice.ts'

export interface StoreChoicesProps {
  /** The app's things, plural and in lower case, for example `tasks`. */
  things: string
  /** The store's label; any but `This browser`, `Google Drive` and `OneDrive` is a folder's. */
  storeLabel: string
  canUseFolder: boolean
  onUseBrowser: () => void
  onUseFolder: () => void
  /** Null when Google Drive cannot be used; the choice is then hidden. */
  onUseDrive: (() => void) | null
}

interface Choice {
  name: string
  text: string
  use: string
  /** The button while this choice is in use; none when there is nothing to do again. */
  again: string | null
  onUse: () => void
}

/** Where things are saved and the choices, the one in use marked, shared by every Settings page. */
export function StoreChoices(props: StoreChoicesProps): JSX.Element {
  const onUseOneDrive = useContext(OneDriveChoiceContext)
  const t = props.things
  const choices: Choice[] = [
    { name: 'This browser', text: 'On this device only. Your other devices do not see them.', use: 'Keep in this browser', again: null, onUse: props.onUseBrowser },
  ]
  if (props.onUseDrive !== null) choices.push({ name: 'Google Drive', text: 'In your own Google Drive, so your phone and your computers share them. You sign in with your Google account.', use: 'Use Google Drive', again: 'Sign in to Google Drive again', onUse: props.onUseDrive })
  if (onUseOneDrive !== null) choices.push({ name: 'OneDrive', text: "In the apps' own folder in your OneDrive, so your iPhone and your computers share them. You sign in with your Microsoft account.", use: 'Use OneDrive', again: 'Sign in to OneDrive again', onUse: onUseOneDrive })
  if (props.canUseFolder) choices.push({ name: 'A folder', text: 'In a folder you choose once. If it is inside OneDrive, Dropbox or Google Drive for desktop, your other computers share them. If the browser needs your OK to open it again, press Open the folder in the notice at the top.', use: 'Use a folder', again: 'Choose another folder', onUse: props.onUseFolder })
  const inUse = ['This browser', 'Google Drive', 'OneDrive'].includes(props.storeLabel) ? props.storeLabel : 'A folder'
  const clouds = onUseOneDrive === null ? 'Google Drive' : 'Google Drive or OneDrive'
  return (
    <>
      <p>Saved in: <strong>{props.storeLabel}</strong></p>
      <ul className="store-choices">
        {choices.map((c) => {
          const active = c.name === inUse
          const label = active ? c.again : c.use
          return (
            <li key={c.name} className={active ? 'store-choice chosen' : 'store-choice'} aria-current={active ? 'true' : undefined}>
              <h3>{c.name}{active && <span className="in-use-mark">In use now</span>}</h3>
              <p>{c.text}</p>
              {label !== null && <button type="button" className="secondary" onClick={c.onUse}>{label}</button>}
            </li>
          )
        })}
      </ul>
      {!props.canUseFolder && <p>{'This browser cannot use a folder, as on an iPhone or iPad. To keep a copy of your ' + t + ' in the Files app, press Download backup on Import and export: it goes to Downloads in Files, and from there you can move it to On My iPhone or OneDrive. To bring it back, press Restore a backup on Import and export.'}</p>}
      <p>This choice is for all the apps. The exception is an app added from Safari to a Mac's Dock or an iPhone's or iPad's home screen: it keeps its own choice, so make the same one there. Except with This browser, each device also keeps its own copy for the apps you have opened there, so they work with no internet and sync when it is back.</p>
      <details className="list-tools">
        <summary>What happens if I switch?</summary>
        <p>{'Nothing is deleted from the place you leave. After you move from this browser to ' + clouds + ', open each app once on this device: the first time, it copies what this browser has. If your ' + t + ' are there already, you see those instead.'}</p>
        <p>When you move to a folder, or back to this browser, only the app you have open brings its things along.</p>
        <p>To bring anything else, press Download backup on Import and export in that app before you switch, and restore it afterwards. Restoring puts back every item as it was in the backup, even one changed since.</p>
      </details>
    </>
  )
}
