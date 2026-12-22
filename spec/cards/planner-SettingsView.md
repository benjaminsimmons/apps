# planner SettingsView.tsx

**File:** `src/planner/SettingsView.tsx`
**Tests:** `tests/planner-SettingsView.test.tsx`
**Depends on:** `src/shared/GeminiKeyForm.tsx`

## Purpose
Settings, in plain words: where tasks are saved, the planning extras switch, and the optional Gemini key.

## Interface
```ts
import type { JSX, ReactNode } from 'react'

export interface SettingsViewProps {
  storeLabel: string
  canUseFolder: boolean
  onUseBrowser: () => void
  onUseFolder: () => void
  /** Null until Google Drive has been set up for these apps; the Drive button is then hidden. */
  onUseDrive: (() => void) | null
  extras: boolean
  onExtras: (on: boolean) => void
  /** The move buttons setting; the Ordering section shows only when `onMoveButtons` is given. */
  moveButtons?: boolean
  onMoveButtons?: (on: boolean) => void
  hasGeminiKey: boolean
  onGeminiKey: (key: string, keep?: boolean) => void
  /** Claude's own copy section (`ClaudeCopy.tsx`), shown straight after where tasks are saved. */
  claude?: ReactNode
  /** The task layouts section (`LayoutsEditor.tsx`), shown whether the extras are on or not. */
  layouts?: ReactNode
  children?: ReactNode
}

export function SettingsView(props: SettingsViewProps): JSX.Element
```

## Rules
- **heading**: a `<section aria-labelledby="view-title" className="settings-page">` with `<h1 id="view-title">` reading `Settings`.
- **section-menu** ("Tidy up the settings page with a menu for different sections"): straight after the `<h1>`, a `<nav className="settings-menu" aria-label="Settings sections">` holding a `<ul>` with one `<li>` per section shown, in page order, each a `<button type="button" className="secondary">` with the section's name: `Where your tasks are saved` (`store-title`), `Claude's own copy` (`claude-copy-title`, only when `claude` is given), `Planning extras` (`extras-title`), `Custom fields` (`fields-title`) and `Task layouts` (`layouts-title`, both only when `layouts` is given), `Ordering` (`ordering-title`, only when `onMoveButtons` is given), and `AI helper` (`ai-title`). Clicking one gives the heading with that id `tabIndex = -1` and focuses it, which scrolls it into view; no link, so the page's address stays the same.
- **sections** ("Make settings a consistent ui"): each of this file's sections (storage, Planning extras with its children, Ordering, AI helper) is a `<section aria-labelledby="<id>">` straight inside the page whose first child is its `<h2 id="<id>">`, with the ids above.
- **storage**: `<h2>` reading `Where your tasks are saved`; a `<p>` reading `Saved in: ` followed by `<strong>` with `storeLabel`; a `<p>` reading `This browser keeps tasks on this device only. A folder you choose can be inside OneDrive, Dropbox or Google Drive for desktop, so your tasks sync to your other computers. The folder is remembered, so you choose it once. If the browser needs your OK to open it again, press Open the folder in the notice at the top. Google Drive keeps them in your own Drive, so your phone and your computers share them. This choice is for all the apps.`; then `type="button"` buttons `Keep in this browser` (calls `onUseBrowser`), `Use a folder` (calls `onUseFolder`, shown only when `canUseFolder` is true) and `Use Google Drive` (calls `onUseDrive`, shown only when `onUseDrive` is not null). The storage buttons sit together in a `<div className="choices">`, so they have a gap between them.
- **claude**: `claude`, when given, comes straight after the storage buttons' `<div className="choices">` and before `Planning extras` (#361 (Planner: merge Claude's own copy of the file, in a folder or in Drive)).
- **extras**: `<h2>` reading `Planning extras`; an `<input type="checkbox" id="extras">` checked when `extras` is true, whose change calls `onExtras` with the new checked value, and a visible `<label htmlFor="extras">` reading `Show areas, priorities and Focus plans`, then, after the checkbox row, a `<p>` reading `This also shows a task's size and token boxes in its details, and the Focus plan that is running at the top of the menu.` Then `children` (the areas editor), only when `extras` is true. The checkbox and its label sit together, box first, in one `<div className="check">`, so the whole row is at least 44px tall and the label is beside the box.
- **layouts**: `layouts`, when given, comes after the Planning extras section (after the checkbox row and the children) and before `AI helper (optional)`, and shows whether `extras` is on or off (Planner: named task screen layouts you can switch).
- **ordering**: when `onMoveButtons` is given, an Ordering section comes after `layouts` and before `AI helper (optional)` ("Remove order arrows from steps as they are now sortable"): `<h2>` reading `Ordering`; then `<div className="check">` holding `<input type="checkbox" id="move-buttons">`, checked when `moveButtons` is true, whose change calls `onMoveButtons` with the new checked value, and `<label htmlFor="move-buttons">` reading `Show move up and down buttons`; then a `<p>` reading `Tasks and steps can be dragged into order. These buttons move them one place at a time, without dragging.` It is off until ticked.
- **gemini**: `<h2>` reading `AI helper (optional)`; a `<p>` reading `Optional, and safe to ignore: everything else works without it. A Gemini key lets Planner suggest the steps for a task, using everything in the task, and the rest of its list if you choose. To get a free key, go to aistudio.google.com, sign in with a Google account, choose Get API key, then copy the key and paste it below. It is sent only to Google.`; then the shared `<GeminiKeyForm hasGeminiKey={props.hasGeminiKey} onGeminiKey={props.onGeminiKey} keyInputId="gemini-key" removeClassName="danger" />` ("Planner: use the shared Gemini key form on Planner's Settings page"). The form holds the `Your Gemini key` box (`className="key-form"`), where the key will be kept, the `Keep the key after this visit` tick box, Save key with its `Key saved.` and `Paste your key into the box first.` status lines, and Remove key. `onGeminiKey` is `(key: string, keep?: boolean) => void`.
- **remove-key**: Remove key is in `GeminiKeyForm`, shown when `hasGeminiKey`, with `className="danger"` like the other delete buttons.
- **code-links** ("Planner: link a task's spec cards and branch"): when `onRepo` is given, a `<section aria-labelledby="code-title">` with `<h2 id="code-title">` reading `Code links` comes before Ordering (and is in the section menu as `Code links`, before `Ordering`). It has a `<p>` reading `With the planning extras on, a task's details have Spec cards and Branch. Name the GitHub repository they are in, and each card and the branch becomes a link that opens it.`, then a `<form className="repo-form">` with `<label htmlFor="repo">` reading `GitHub repository`, `<input id="repo" type="text" autoComplete="off" placeholder="owner/name">` starting with `repo`, and a submit button `Save repository`. Submitting calls `onRepo(text)`; when it returns true, a `<p role="status">` reads `Repository removed.` for blank text and `Repository saved.` otherwise.

## Out of scope
Checking the key works, picking the folder (the parent does that).

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { useState } from 'react'
import type { JSX, ReactNode } from 'react'
=======
import { useState } from 'react'
import { GeminiKeyForm } from '../shared/GeminiKeyForm.tsx'
import type { JSX, ReactNode } from 'react'
>>>>>>> REPLACE
<<<<<<< SEARCH
  onGeminiKey: (key: string) => void
=======
  /** Saves the key; `keep` false uses it for this visit only. `''` removes it. */
  onGeminiKey: (key: string, keep?: boolean) => void
>>>>>>> REPLACE
<<<<<<< SEARCH
export function SettingsView(props: SettingsViewProps): JSX.Element {
  const [status, setStatus] = useState<ReactNode>(null)
  const [repoStatus, setRepoStatus] = useState('')
=======
export function SettingsView(props: SettingsViewProps): JSX.Element {
  const [repoStatus, setRepoStatus] = useState('')
>>>>>>> REPLACE
<<<<<<< SEARCH
      <p>Optional, and safe to ignore: everything else works without it. A Gemini key lets Planner suggest the steps for a task, using everything in the task, and the rest of its list if you choose. To get a free key, go to aistudio.google.com, sign in with a Google account, choose Get API key, then copy the key and paste it below. The key is kept in this browser and, when you use Google Drive, in a hidden folder of your own Drive, so your other devices have it too. It is sent only to Google.</p>
=======
      <p>Optional, and safe to ignore: everything else works without it. A Gemini key lets Planner suggest the steps for a task, using everything in the task, and the rest of its list if you choose. To get a free key, go to aistudio.google.com, sign in with a Google account, choose Get API key, then copy the key and paste it below. It is sent only to Google.</p>
>>>>>>> REPLACE
<<<<<<< SEARCH
      <form className="key-form" onSubmit={(e) => {
        e.preventDefault()
        const input = e.currentTarget.querySelector('input') as HTMLInputElement
        const trimmed = input.value.trim()
        if (trimmed) {
          props.onGeminiKey(trimmed)
          input.value = ''
          setStatus(<p role="status">Key saved.</p>)
        } else {
          setStatus(<p role="status">Paste your key into the box first.</p>)
        }
      }}>
        <label htmlFor="gemini-key">Your Gemini key</label>
        <input 
          id="gemini-key" 
          type="password" 
          autoComplete="off"
        />
        <button type="submit">Save key</button>
        {status}
      </form>
      
      {props.hasGeminiKey && (
        <>
          <p>A key is saved in this browser, and in your Google Drive when you use it.</p>
          <button type="button" className="danger" onClick={() => props.onGeminiKey('')}>Remove key</button>
        </>
      )}
=======
      <GeminiKeyForm hasGeminiKey={props.hasGeminiKey} onGeminiKey={props.onGeminiKey} keyInputId="gemini-key" removeClassName="danger" />
>>>>>>> REPLACE
```
