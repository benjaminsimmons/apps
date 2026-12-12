# menu MenuSettingsView.tsx

**File:** `src/menu/MenuSettingsView.tsx`
**Tests:** `tests/menu-MenuSettingsView.test.tsx`
**Depends on:** none

## Purpose
The Menu planner's settings: where meals are saved (the same three choices as the other apps, in its own file),
and the optional Gemini key that reads best-before dates the app could not make out by itself.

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
- **heading**: a `<section aria-labelledby="view-title">` with `<h1 id="view-title">` reading `Settings`.
- **storage**: `<h2>` reading `Where your meals are saved`; a `<p>` reading `Saved in: ` then `<strong>` with `storeLabel`; a `<p>` reading `This browser keeps meals on this device only. A folder on this computer can be inside OneDrive, Dropbox or Google Drive for desktop, so your meals sync to your other computers.`; then a `<div className="choices">` with `type="button"` buttons `Keep in this browser` (`onUseBrowser`), `Use a folder on this computer` (`onUseFolder`, only when `canUseFolder`), and `Use Google Drive` (`onUseDrive`, only when it is not null).
- **gemini**: `<h2>` reading `AI helper (optional)`; a `<p>` reading `Optional, and safe to ignore: everything else works without it. A Gemini key lets Menu planner read best-before dates it could not make out by itself, when you ask it to. To get a free key, go to aistudio.google.com, sign in with a Google account, choose Get API key, then copy the key and paste it below. The key stays in this browser and is sent only to Google, with the words you ask it to read.`; a `<form>` with a visible `<label htmlFor="menu-gemini-key">` reading `Your Gemini key`, `<input id="menu-gemini-key" type="password" autoComplete="off">` starting empty, and `<button type="submit">` reading `Save key`. Submitting calls `preventDefault()`; with trimmed text it calls `onGeminiKey(trimmed)`, empties the box and shows `<p role="status">` reading `Key saved.`; with no text it shows `Paste your key into the box first.` in that line instead.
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
