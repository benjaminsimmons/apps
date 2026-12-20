import type { JSX } from 'react'
import { SettingsView } from '../shared/SettingsView.tsx'

export interface TripSettingsViewProps {
  storeLabel: string
  canUseFolder: boolean
  onUseBrowser: () => void
  onUseFolder: () => void
  /** Null until Google Drive has been set up; the button is then hidden. */
  onUseDrive: (() => void) | null
  hasGeminiKey: boolean
  onGeminiKey: (key: string) => void
}

const AI_HELP = 'Optional, and safe to ignore: everything else works without it. A Gemini key lets Trip planner fill in a booking from a confirmation email you paste. To get a free key, go to aistudio.google.com, sign in with a Google account, choose Get API key, then copy the key and paste it below. The key is kept in this browser and, when you use Google Drive, in a hidden folder of your own Drive, so your other devices have it too. It is sent only to Google, with the email you paste, or with what you ask and the trip details you left ticked under "Ask an AI".'

export function TripSettingsView(props: TripSettingsViewProps): JSX.Element {
  return <SettingsView {...props} things="trips" aiHelp={AI_HELP} keyInputId="trip-gemini-key" />
}
