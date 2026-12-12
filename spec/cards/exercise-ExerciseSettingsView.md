# exercise ExerciseSettingsView.tsx

**File:** `src/exercise/ExerciseSettingsView.tsx`
**Tests:** `tests/exercise-ExerciseSettingsView.test.tsx`
**Depends on:** none

## Purpose
The Exercise planner's settings: where plans and logged sets are saved (the same three choices as the other apps, in its own file),
and the optional Gemini key that drafts or changes a plan when asked.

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
- **heading**: a `<section aria-labelledby="view-title">` with `<h1 id="view-title">` reading `Settings`.
- **storage**: `<h2>` reading `Where your exercise plans are saved`; a `<p>` reading `Saved in: ` then `<strong>` with `storeLabel`; a `<p>` reading `This browser keeps your plans and logged sets on this device only. A folder on this computer can be inside OneDrive, Dropbox or Google Drive for desktop, so they sync to your other computers.`; then a `<div className="choices">` with `type="button"` buttons `Keep in this browser` (`onUseBrowser`), `Use a folder on this computer` (`onUseFolder`, only when `canUseFolder`), and `Use Google Drive` (`onUseDrive`, only when it is not null).
- **gemini**: `<h2>` reading `AI helper (optional)`; a `<p>` reading `Optional, and safe to ignore: everything else works without it. A Gemini key lets Exercise planner draft a plan, or change one, from what you write, when you ask it to. You check the draft before anything is saved. To get a free key, go to aistudio.google.com, sign in with a Google account, choose Get API key, then copy the key and paste it below. The key stays in this browser and is sent only to Google, with what you write and the names of your exercises.`; a `<form>` with a visible `<label htmlFor="exercise-gemini-key">` reading `Your Gemini key`, `<input id="exercise-gemini-key" type="password" autoComplete="off">` starting empty, and `<button type="submit">` reading `Save key`. Submitting calls `preventDefault()`; with trimmed text it calls `onGeminiKey(trimmed)`, empties the box and shows `<p role="status">` reading `Key saved.`; with no text it shows `Paste your key into the box first.` in that line instead.
- **remove-key**: when `hasGeminiKey` is true, a `<p>` reading `A key is saved in this browser.` and a `type="button"` button `Remove key` with `className="secondary"` that calls `onGeminiKey('')`.

## Shape
```tsx
import { useState, type FormEvent, type JSX } from 'react'

const [key, setKey] = useState('')
const [status, setStatus] = useState('')
const save = (event: FormEvent) => {
  event.preventDefault()
  const trimmed = key.trim()
  if (trimmed === '') { setStatus('Paste your key into the box first.'); return }
  props.onGeminiKey(trimmed)
  setKey('')
  setStatus('Key saved.')
}
```

## Out of scope
Choosing a folder or signing in (the app does that).
