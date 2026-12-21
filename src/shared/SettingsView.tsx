import type { JSX } from 'react'
import { GeminiKeyForm } from './GeminiKeyForm.tsx'

export interface SettingsViewProps {
  storeLabel: string
  canUseFolder: boolean
  onUseBrowser: () => void
  onUseFolder: () => void
  /** Null when Google Drive cannot be used; the button is then hidden. */
  onUseDrive: (() => void) | null
  hasGeminiKey: boolean
  /** `keep` false uses the key for this visit only. */
  onGeminiKey: (key: string, keep?: boolean) => void
  /** The app's things, plural and in lower case, for example `meals`. */
  things: string
  /** The whole paragraph under `AI helper (optional)`. */
  aiHelp: string
  /** The id of the key box, for example `menu-gemini-key`. */
  keyInputId: string
}

export function SettingsView(props: SettingsViewProps): JSX.Element {
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Settings</h1>
      <h2>{'Where your ' + props.things + ' are saved'}</h2>
      <p>Saved in: <strong>{props.storeLabel}</strong></p>
      <p>{'This browser keeps ' + props.things + ' on this device only. A folder you choose can be inside OneDrive, Dropbox or Google Drive for desktop, so your ' + props.things + ' sync to your other computers. The folder is remembered, so you choose it once. If the browser needs your OK to open it again, press Open the folder in the notice at the top. Google Drive keeps them in your own Drive, so your phone and your computers share them. This choice is for all the apps.'}</p>
      <div className="choices">
        <button type="button" onClick={props.onUseBrowser}>Keep in this browser</button>
        {props.canUseFolder && <button type="button" onClick={props.onUseFolder}>Use a folder</button>}
        {props.onUseDrive !== null && <button type="button" onClick={props.onUseDrive}>Use Google Drive</button>}
      </div>
      <h2>AI helper (optional)</h2>
      <p>{props.aiHelp}</p>
      <GeminiKeyForm hasGeminiKey={props.hasGeminiKey} onGeminiKey={props.onGeminiKey} keyInputId={props.keyInputId} />
    </section>
  )
}
