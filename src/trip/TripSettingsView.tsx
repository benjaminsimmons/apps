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

const AI_HELP = 'A Gemini key lets Trip planner fill in a booking from a confirmation email you paste.'
const AI_SENT = 'Your key is sent only to Google, with the email you paste, or with what you ask and the trip details you left ticked under "Ask an AI".'

export function TripSettingsView(props: TripSettingsViewProps): JSX.Element {
  return <SettingsView {...props} things="trips" aiHelp={AI_HELP} aiSent={AI_SENT} keyInputId="trip-gemini-key" />
}
