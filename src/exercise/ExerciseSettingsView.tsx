import type { JSX } from 'react'
import { SettingsView } from '../shared/SettingsView.tsx'

export interface ExerciseSettingsViewProps {
  storeLabel: string
  canUseFolder: boolean
  onUseBrowser: () => void
  onUseFolder: () => void
  /** Null when Google Drive cannot be used; the button is then hidden. */
  onUseDrive: (() => void) | null
  hasGeminiKey: boolean
  onGeminiKey: (key: string) => void
}

const AI_HELP = 'Optional, and safe to ignore: everything else works without it. A Gemini key lets Exercise planner draft a plan, or change one, write how to do an exercise, or suggest new exercises, from what you write, when you ask it to. You check what it gives before anything is saved. To get a free key, go to aistudio.google.com, sign in with a Google account, choose Get API key, then copy the key and paste it below. The key is kept in this browser and, when you use Google Drive, in a hidden folder of your own Drive, so your other devices have it too. It is sent only to Google, with what you write, the names of your exercises, the names of your exercise types with what each counts, and the plan you ask it to change.'

export function ExerciseSettingsView(props: ExerciseSettingsViewProps): JSX.Element {
  return <SettingsView {...props} things="exercise plans" aiHelp={AI_HELP} keyInputId="exercise-gemini-key" />
}
