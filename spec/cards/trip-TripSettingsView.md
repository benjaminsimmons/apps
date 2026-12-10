# trip TripSettingsView.tsx

**File:** `src/trip/TripSettingsView.tsx`
**Tests:** `tests/trip-TripSettingsView.test.tsx`
**Depends on:** (none)

## Purpose
The Trip planner's settings: where trips are saved (the same three choices as the Planner, in its own file), and
the optional Gemini key that fills in a booking from a pasted email.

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
- **heading**: a `<section aria-labelledby="view-title">` with `<h1 id="view-title">` reading `Settings`.
- **storage**: `<h2>` reading `Where your trips are saved`; a `<p>` reading `Saved in: ` then `<strong>` with `storeLabel`; a `<p>` reading `This browser keeps trips on this device only. A folder on this computer can be inside OneDrive, Dropbox or Google Drive for desktop, so your trips sync to your other computers.`; then a `<div className="choices">` with `type="button"` buttons `Keep in this browser` (`onUseBrowser`), `Use a folder on this computer` (`onUseFolder`, only when `canUseFolder`), and `Use Google Drive` (`onUseDrive`, only when it is not null).
- **gemini**: `<h2>` reading `AI helper (optional)`; a `<p>` reading `Optional, and safe to ignore: everything else works without it. A Gemini key lets Trip planner fill in a booking from a confirmation email you paste. To get a free key, go to aistudio.google.com, sign in with a Google account, choose Get API key, then copy the key and paste it below. The key stays in this browser and is sent only to Google, with the email you paste.`; a `<form>` with a visible `<label htmlFor="trip-gemini-key">` reading `Your Gemini key`, `<input id="trip-gemini-key" type="password" autoComplete="off">` starting empty, and `<button type="submit">` reading `Save key`. Submitting calls `preventDefault()`; with trimmed text it calls `onGeminiKey(trimmed)`, empties the box and shows `<p role="status">` reading `Key saved.`; with no text it shows `Paste your key into the box first.` in that line instead.
- **remove-key**: when `hasGeminiKey` is true, a `<p>` reading `A key is saved in this browser.` and a `type="button"` button `Remove key` with `className="secondary"` that calls `onGeminiKey('')`.

## Out of scope
Choosing a folder or signing in (the app does that).
