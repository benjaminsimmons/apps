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

const AI_HELP = 'A Gemini key lets Menu planner suggest meals, and snacks and desserts to freeze, with their ingredients, write their recipes, estimate a meal\'s nutrition, read best-before dates it could not make out by itself, and read a receipt from its text or a photo, when you ask it to.'
const AI_SENT = 'Your key is sent only to Google, with what you write or ask it to read, a photo of a receipt included, the names of your meals, freezer snacks, shops and the food in the week you chose, the ingredients of a meal or freezer snack when it writes the recipe, a meal\'s ingredients, recipe and how many it serves when it estimates nutrition, every meal with its ingredients and recipe when you change meals in bulk, which meals you plan each day, your food preferences, and today\'s date.'

export function MenuSettingsView(props: MenuSettingsViewProps): JSX.Element {
  return <SettingsView {...props} things="meals" aiHelp={AI_HELP} aiSent={AI_SENT} keyInputId="menu-gemini-key" />
}
