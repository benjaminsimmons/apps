# trip TripSettingsView.tsx

**File:** `src/trip/TripSettingsView.tsx`
**Tests:** `tests/trip-TripSettingsView.test.tsx`
**Depends on:** `src/shared/SettingsView.tsx`

## Purpose
The Trip planner's settings: where trips are saved (the same three choices as the other apps, in its own file),
and the optional Gemini key that fills in a booking from a pasted email. The page itself is the shared `SettingsView` in `src/shared/SettingsView.tsx`; this file gives it
the Trip planner's word for its things, its AI-helper paragraph and the id of the key box.

## Interface
```ts
import type { JSX } from 'react'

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

export function TripSettingsView(props: TripSettingsViewProps): JSX.Element
```

## Rules
- **heading**: it renders the shared `SettingsView` and nothing else, exactly as in the Shape: a `<section aria-labelledby="view-title">` with `<h1 id="view-title">` reading `Settings`.
- **storage**: `<h2>` reading `Where your trips are saved`; `Saved in: ` with `storeLabel` in `<strong>`; the sentence `This browser keeps trips on this device only. …`; and the `div.choices` buttons `Keep in this browser`, `Use a folder` (only when `canUseFolder`) and `Use Google Drive` (only when `onUseDrive` is not null).
- **gemini**: the AI-helper paragraph reads exactly `AI_HELP` in the Shape; the key box has id `trip-gemini-key`; saving an empty box shows `Paste your key into the box first.`, saving a key calls `onGeminiKey` with it trimmed and shows `Key saved.`.
- **remove-key**: when `hasGeminiKey` is true, the `Remove key` button with `className="secondary"` calls `onGeminiKey('')`.

## Shape
The whole file, exactly:
```tsx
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
```
`AI_HELP` is not exported.

## Out of scope
Choosing a folder or signing in (the app does that), the page's markup (the shared `SettingsView` has it).

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
const AI_HELP = 'Optional, and safe to ignore: everything else works without it. A Gemini key lets Trip planner fill in a booking from a confirmation email you paste. To get a free key, go to aistudio.google.com, sign in with a Google account, choose Get API key, then copy the key and paste it below. The key is kept in this browser and, when you use Google Drive, in a hidden folder of your own Drive, so your other devices have it too. It is sent only to Google, with the email you paste.'
=======
const AI_HELP = 'Optional, and safe to ignore: everything else works without it. A Gemini key lets Trip planner fill in a booking from a confirmation email you paste. To get a free key, go to aistudio.google.com, sign in with a Google account, choose Get API key, then copy the key and paste it below. The key is kept in this browser and, when you use Google Drive, in a hidden folder of your own Drive, so your other devices have it too. It is sent only to Google, with the email you paste, or with what you ask and the trip details you left ticked under "Ask an AI".'
>>>>>>> REPLACE
```
