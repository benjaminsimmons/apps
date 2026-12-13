# exercise ExerciseSettingsView.tsx

**File:** `src/exercise/ExerciseSettingsView.tsx`
**Tests:** `tests/exercise-ExerciseSettingsView.test.tsx`
**Depends on:** `src/shared/SettingsView.tsx`

## Purpose
The Exercise planner's settings: where plans and logged sets are saved (the same three choices as the other apps,
in its own file), and the optional Gemini key that drafts or changes a plan, writes how to do an exercise, or suggests new exercises, when asked. The page itself is the
shared `SettingsView` in `src/shared/SettingsView.tsx`; this file gives it the Exercise planner's word for its
things, its AI-helper paragraph and the id of the key box, exactly as the Menu planner's `MenuSettingsView` does.

## Interface
```ts
import type { JSX } from 'react'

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

export function ExerciseSettingsView(props: ExerciseSettingsViewProps): JSX.Element
```

## Rules
- **heading**: it renders the shared `SettingsView` and nothing else, exactly as in the Shape: a `<section aria-labelledby="view-title">` with `<h1 id="view-title">` reading `Settings`.
- **storage**: `<h2>` reading `Where your exercise plans are saved`; `Saved in: ` with `storeLabel` in `<strong>`; the sentence `This browser keeps exercise plans on this device only. …`; and the `div.choices` buttons `Keep in this browser`, `Use a folder on this computer` (only when `canUseFolder`) and `Use Google Drive` (only when `onUseDrive` is not null).
- **gemini**: the AI-helper paragraph reads exactly `AI_HELP` in the Shape; the key box has id `exercise-gemini-key`; saving an empty box shows `Paste your key into the box first.`, saving a key calls `onGeminiKey` with it trimmed and shows `Key saved.`.
- **remove-key**: when `hasGeminiKey` is true, the `Remove key` button with `className="secondary"` calls `onGeminiKey('')`.

## Shape
The whole file, exactly:
```tsx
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
```
`AI_HELP` is not exported.

## Out of scope
Choosing a folder or signing in (the app does that), the page's markup (the shared `SettingsView` has it).
