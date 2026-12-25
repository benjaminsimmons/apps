import type { JSX } from 'react'
import { SettingsView } from '../shared/SettingsView.tsx'

export interface MenuSettingsViewProps {
  storeLabel: string
  canUseFolder: boolean
  onUseBrowser: () => void
  onUseFolder: () => void
  /** Null when Google Drive cannot be used; the button is then hidden. */
  onUseDrive: (() => void) | null
  hasGeminiKey: boolean
  onGeminiKey: (key: string) => void
}

const AI_HELP = 'Optional, and safe to ignore: everything else works without it. A Gemini key lets Menu planner suggest meals with their ingredients, write a meal\'s recipe, read best-before dates it could not make out by itself, and read a messy receipt, when you ask it to. To get a free key, go to aistudio.google.com, sign in with a Google account, choose Get API key, then copy the key and paste it below. The key is kept in this browser and, when you use Google Drive, in a hidden folder of your own Drive, so your other devices have it too. It is sent only to Google, with what you write or ask it to read, the names of your meals, shops and this week\'s food, a meal\'s ingredients when it writes its recipe, every meal with its ingredients and recipe when you change meals in bulk, your food preferences, and today\'s date.'

export function MenuSettingsView(props: MenuSettingsViewProps): JSX.Element {
  return <SettingsView {...props} things="meals" aiHelp={AI_HELP} keyInputId="menu-gemini-key" />
}
