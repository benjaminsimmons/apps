# menu MenuSettingsView.tsx

**File:** `src/menu/MenuSettingsView.tsx`
**Tests:** `tests/menu-MenuSettingsView.test.tsx`
**Depends on:** `src/shared/SettingsView.tsx`

## Purpose
The Menu planner's settings: where meals are saved (the same three choices as the other apps, in its own file),
and the optional Gemini key that suggests meals, writes recipes and reads best-before dates the app could not make out by itself. The page itself is the shared `SettingsView` in `src/shared/SettingsView.tsx`; this file gives it
the Menu planner's word for its things, its AI-helper paragraph and the id of the key box.

## Interface
```ts
import type { JSX } from 'react'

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

export function MenuSettingsView(props: MenuSettingsViewProps): JSX.Element
```

## Rules
- **heading**: it renders the shared `SettingsView` and nothing else, exactly as in the Shape: a `<section aria-labelledby="view-title">` with `<h1 id="view-title">` reading `Settings`.
- **storage**: `<h2>` reading `Where your meals are saved`; `Saved in: ` with `storeLabel` in `<strong>`; the sentence `This browser keeps meals on this device only. …`; and the `div.choices` buttons `Keep in this browser`, `Use a folder` (only when `canUseFolder`) and `Use Google Drive` (only when `onUseDrive` is not null).
- **gemini**: the AI-helper paragraph reads exactly `AI_HELP` in the Shape; the key box has id `menu-gemini-key`; saving an empty box shows `Paste your key into the box first.`, saving a key calls `onGeminiKey` with it trimmed and shows `Key saved.`.
- **remove-key**: when `hasGeminiKey` is true, the `Remove key` button with `className="secondary"` calls `onGeminiKey('')`.
- **receipt**: the Gemini help says the key lets Menu planner `suggest meals with their ingredients, write a meal's recipe, read best-before dates it could not make out by itself, and read a messy receipt, when you ask it to.` ("Menu planner: scan a supermarket receipt to load ingredients").

## Shape
The whole file, exactly:
```tsx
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
```
`AI_HELP` is not exported.

## Out of scope
Choosing a folder or signing in (the app does that), the page's markup (the shared `SettingsView` has it).

## Exact code
Tested in a scratch copy; the runner applies it.

```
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
```
