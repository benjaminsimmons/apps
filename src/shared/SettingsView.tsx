import type { JSX } from 'react'
import { GeminiSetup } from './GeminiSetup.tsx'
import { GeminiKeyForm } from './GeminiKeyForm.tsx'
import { StoreChoices } from './StoreChoices.tsx'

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
  /** What a Gemini key lets the app do, and what is then sent to Google (`GeminiSetup`). */
  aiHelp: string
  aiSent: string
  /** The id of the key box, for example `menu-gemini-key`. */
  keyInputId: string
}

export function SettingsView(props: SettingsViewProps): JSX.Element {
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Settings</h1>
      <h2>{'Where your ' + props.things + ' are saved'}</h2>
      <StoreChoices things={props.things} storeLabel={props.storeLabel} canUseFolder={props.canUseFolder}
        onUseBrowser={props.onUseBrowser} onUseFolder={props.onUseFolder} onUseDrive={props.onUseDrive} />
      <h2>AI helper (optional)</h2>
      <GeminiSetup what={props.aiHelp} sent={props.aiSent} />
      <GeminiKeyForm hasGeminiKey={props.hasGeminiKey} onGeminiKey={props.onGeminiKey} keyInputId={props.keyInputId} />
    </section>
  )
}
