# shared SettingsView.tsx

**File:** `src/shared/SettingsView.tsx`
**Tests:** `tests/shared-SettingsView.test.tsx`
**Depends on:** `src/shared/GeminiKeyForm.tsx`

## Purpose
The settings page the Trip planner, Menu planner and Exercise planner share: where the app's things are saved (this browser,
a folder you choose, or Google Drive) and the optional Gemini key form. Each app passes the word for its
things (`trips`, `meals`, `exercise plans`), its own sentence about what the AI helper does, and the id of the key box.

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
  onGeminiKey: (key: string) => void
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
- **storage**: `<h2>` reading `Where your ` + `things` + ` are saved`; a `<p>` reading `Saved in: ` then `<strong>` with `storeLabel`; a `<p>` reading `This browser keeps ` + `things` + ` on this device only. A folder you choose can be inside OneDrive, Dropbox or Google Drive for desktop, so your ` + `things` + ` sync to your other computers. The folder is remembered, so you choose it once. If the browser needs your OK to open it again, press Open the folder in the notice at the top. Google Drive keeps them in your own Drive, so your phone and your computers share them. This choice is for all the apps.`; then a `<div className="choices">` with `type="button"` buttons `Keep in this browser` (`onUseBrowser`), `Use a folder` (`onUseFolder`, only when `canUseFolder`), and `Use Google Drive` (`onUseDrive`, only when it is not null).
- **gemini**: `<h2>` reading `AI helper (optional)`; a `<p>` reading `aiHelp`; then `<GeminiKeyForm hasGeminiKey={props.hasGeminiKey} onGeminiKey={props.onGeminiKey} keyInputId={props.keyInputId} />`, which holds the key box, the warning of where the key is kept, the tick box to keep it, the status line and Remove key. `onGeminiKey` is `(key: string, keep?: boolean) => void`.
- **remove-key**: Remove key is in `GeminiKeyForm`.

## Shape
The whole file, exactly:
```tsx
import { useState, type FormEvent, type JSX } from 'react'

export interface SettingsViewProps {
  storeLabel: string
  canUseFolder: boolean
  onUseBrowser: () => void
  onUseFolder: () => void
  /** Null when Google Drive cannot be used; the button is then hidden. */
  onUseDrive: (() => void) | null
  hasGeminiKey: boolean
  onGeminiKey: (key: string) => void
  /** The app's things, plural and in lower case, for example `meals`. */
  things: string
  /** The whole paragraph under `AI helper (optional)`. */
  aiHelp: string
  /** The id of the key box, for example `menu-gemini-key`. */
  keyInputId: string
}

export function SettingsView(props: SettingsViewProps): JSX.Element {
  const [key, setKey] = useState('')
  const [status, setStatus] = useState('')

  const save = (event: FormEvent) => {
    event.preventDefault()
    const trimmed = key.trim()
    if (trimmed === '') {
      setStatus('Paste your key into the box first.')
      return
    }
    props.onGeminiKey(trimmed)
    setKey('')
    setStatus('Key saved.')
  }

  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Settings</h1>
      <h2>{'Where your ' + props.things + ' are saved'}</h2>
      <p>Saved in: <strong>{props.storeLabel}</strong></p>
      <p>{'This browser keeps ' + props.things + ' on this device only. A folder you choose can be inside OneDrive, Dropbox or Google Drive for desktop, so your ' + props.things + ' sync to your other computers. The folder is remembered, so you choose it once. If the browser needs your OK to open it again, press Open the folder in the notice at the top. Google Drive keeps them in your own Drive, so your phone and your computers share them. This choice is for all the apps.'}</p>
      <div className="choices">
        <button type="button" onClick={props.onUseBrowser}>Keep in this browser</button>
        {props.canUseFolder && <button type="button" onClick={props.onUseFolder}>Use a folder</button>}
        {props.onUseDrive !== null && <button type="button" onClick={props.onUseDrive}>Use Google Drive</button>}
      </div>
      <h2>AI helper (optional)</h2>
      <p>{props.aiHelp}</p>
      <form className="key-form" onSubmit={save}>
        <label htmlFor={props.keyInputId}>Your Gemini key</label>
        <input id={props.keyInputId} type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} />
        <button type="submit">Save key</button>
      </form>
      {status && <p role="status">{status}</p>}
      {props.hasGeminiKey && (
        <>
          <p>A key is saved in this browser, and in your Google Drive when you use it.</p>
          <button type="button" className="secondary" onClick={() => props.onGeminiKey('')}>Remove key</button>
        </>
      )}
    </section>
  )
}
```
Each text is written as one string so the paragraph's text is exactly the sentence in the Rules.

## Out of scope
Choosing a folder or signing in (the app does that), the Planner's settings page (it has a planning-extras
section and its own layout, so it keeps its own file).

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { useState, type FormEvent, type JSX } from 'react'
=======
import type { JSX } from 'react'
import { GeminiKeyForm } from './GeminiKeyForm.tsx'
>>>>>>> REPLACE
<<<<<<< SEARCH
  onGeminiKey: (key: string) => void
=======
  /** `keep` false uses the key for this visit only. */
  onGeminiKey: (key: string, keep?: boolean) => void
>>>>>>> REPLACE
<<<<<<< SEARCH
export function SettingsView(props: SettingsViewProps): JSX.Element {
  const [key, setKey] = useState('')
  const [status, setStatus] = useState('')

  const save = (event: FormEvent) => {
    event.preventDefault()
    const trimmed = key.trim()
    if (trimmed === '') {
      setStatus('Paste your key into the box first.')
      return
    }
    props.onGeminiKey(trimmed)
    setKey('')
    setStatus('Key saved.')
  }

  return (
=======
export function SettingsView(props: SettingsViewProps): JSX.Element {
  return (
>>>>>>> REPLACE
<<<<<<< SEARCH
      <form className="key-form" onSubmit={save}>
        <label htmlFor={props.keyInputId}>Your Gemini key</label>
        <input id={props.keyInputId} type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} />
        <button type="submit">Save key</button>
      </form>
      {status && <p role="status">{status}</p>}
      {props.hasGeminiKey && (
        <>
          <p>A key is saved in this browser, and in your Google Drive when you use it.</p>
          <button type="button" className="secondary" onClick={() => props.onGeminiKey('')}>Remove key</button>
        </>
      )}
=======
      <GeminiKeyForm hasGeminiKey={props.hasGeminiKey} onGeminiKey={props.onGeminiKey} keyInputId={props.keyInputId} />
>>>>>>> REPLACE
```
