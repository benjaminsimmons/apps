# shared SettingsView.tsx

**File:** `src/shared/SettingsView.tsx`
**Tests:** `tests/shared-SettingsView.test.tsx`
**Depends on:** `src/shared/GeminiKeyForm.tsx`, `src/shared/StoreChoices.tsx`

## Purpose
The settings page the Trip planner, Menu planner and Exercise planner share: where the app's things are saved
(the shared `StoreChoices`) and the optional Gemini key form. Each app passes the word for its things
(`trips`, `meals`, `exercise plans`), its own sentence about what the AI helper does, and the id of the key box.

## Interface
```ts
import type { JSX } from 'react'

export interface SettingsViewProps {
  storeLabel: string
  canUseFolder: boolean
  onUseBrowser: () => void
  onUseFolder: () => void
  /** Null when Google Drive cannot be used; the button is then hidden. */
  onUseDrive: (() => void) | null
  hasGeminiKey: boolean
  /** `keep` false uses the key for this visit only. */
  onGeminiKey: (key: string, keep?: boolean) => void
  /** The app's things, plural and in lower case, for example `meals`. */
  things: string
  /** The whole paragraph under `AI helper (optional)`. */
  aiHelp: string
  /** The id of the key box, for example `menu-gemini-key`. */
  keyInputId: string
}

export function SettingsView(props: SettingsViewProps): JSX.Element
```

## Rules
- **heading**: a `<section aria-labelledby="view-title">` with `<h1 id="view-title">` reading `Settings`.
- **storage**: `<h2>` reading `Where your ` + `things` + ` are saved`, then `<StoreChoices things={props.things} storeLabel={props.storeLabel} canUseFolder={props.canUseFolder} onUseBrowser={props.onUseBrowser} onUseFolder={props.onUseFolder} onUseDrive={props.onUseDrive} />`, which holds the `Saved in:` line, the paragraphs about each place, and the `<div className="choices">` buttons (Use OneDrive among them when the app offers it). This file writes none of that text itself.
- **gemini**: `<h2>` reading `AI helper (optional)`; a `<p>` reading `aiHelp`; then `<GeminiKeyForm hasGeminiKey={props.hasGeminiKey} onGeminiKey={props.onGeminiKey} keyInputId={props.keyInputId} />`, which holds the key box, the warning of where the key is kept, the tick box to keep it, the status line and Remove key.
- **remove-key**: Remove key is in `GeminiKeyForm`.

## Shape
The whole file, exactly:
```tsx
import type { JSX } from 'react'
import { GeminiKeyForm } from './GeminiKeyForm.tsx'
import { StoreChoices } from './StoreChoices.tsx'

export interface SettingsViewProps {
  storeLabel: string
  canUseFolder: boolean
  onUseBrowser: () => void
  onUseFolder: () => void
  /** Null when Google Drive cannot be used; the button is then hidden. */
  onUseDrive: (() => void) | null
  hasGeminiKey: boolean
  /** `keep` false uses the key for this visit only. */
  onGeminiKey: (key: string, keep?: boolean) => void
  /** The app's things, plural and in lower case, for example `meals`. */
  things: string
  /** The whole paragraph under `AI helper (optional)`. */
  aiHelp: string
  /** The id of the key box, for example `menu-gemini-key`. */
  keyInputId: string
}

export function SettingsView(props: SettingsViewProps): JSX.Element {
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Settings</h1>
      <h2>{'Where your ' + props.things + ' are saved'}</h2>
      <StoreChoices things={props.things} storeLabel={props.storeLabel} canUseFolder={props.canUseFolder}
        onUseBrowser={props.onUseBrowser} onUseFolder={props.onUseFolder} onUseDrive={props.onUseDrive} />
      <h2>AI helper (optional)</h2>
      <p>{props.aiHelp}</p>
      <GeminiKeyForm hasGeminiKey={props.hasGeminiKey} onGeminiKey={props.onGeminiKey} keyInputId={props.keyInputId} />
    </section>
  )
}
```

## Out of scope
Choosing a folder or signing in (the app does that), the Planner's settings page (it has more sections and its own
layout, so it keeps its own file, and shows the same `StoreChoices`).

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { GeminiKeyForm } from './GeminiKeyForm.tsx'

=======
import { GeminiKeyForm } from './GeminiKeyForm.tsx'
import { StoreChoices } from './StoreChoices.tsx'

>>>>>>> REPLACE
<<<<<<< SEARCH
      <p>Saved in: <strong>{props.storeLabel}</strong></p>
      <p>{'This browser keeps ' + props.things + ' on this device only. A folder you choose can be inside OneDrive, Dropbox or Google Drive for desktop, so your ' + props.things + ' sync to your other computers. The folder is remembered, so you choose it once. If the browser needs your OK to open it again, press Open the folder in the notice at the top. Google Drive keeps them in your own Drive, so your phone and your computers share them. This choice is for all the apps.'}</p>
      <div className="choices">
        <button type="button" onClick={props.onUseBrowser}>Keep in this browser</button>
        {props.canUseFolder && <button type="button" onClick={props.onUseFolder}>Use a folder</button>}
        {props.onUseDrive !== null && <button type="button" onClick={props.onUseDrive}>Use Google Drive</button>}
      </div>
=======
      <StoreChoices things={props.things} storeLabel={props.storeLabel} canUseFolder={props.canUseFolder}
        onUseBrowser={props.onUseBrowser} onUseFolder={props.onUseFolder} onUseDrive={props.onUseDrive} />
>>>>>>> REPLACE
```
