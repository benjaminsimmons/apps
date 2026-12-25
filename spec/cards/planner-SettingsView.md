# planner SettingsView.tsx

**File:** `src/planner/SettingsView.tsx`
**Tests:** `tests/planner-SettingsView.test.tsx`
**Depends on:** `src/shared/GeminiKeyForm.tsx`, `src/shared/StoreChoices.tsx`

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
  /** The repository for task links (GitHub or Azure DevOps), as `owner/name`; the Code links section shows only when `onRepo` is given. */
  repo?: string
  /** Saves the repository, or removes it when blank; false when it could not be read. */
  onRepo?: (text: string) => boolean
  hasGeminiKey: boolean
  /** Saves the key; `keep` false uses it for this visit only. `''` removes it. */
  onGeminiKey: (key: string, keep?: boolean) => void
  /** Claude's own copy section (`ClaudeCopy.tsx`), shown straight after where tasks are saved. */
  claude?: ReactNode
  /** The changes Claude proposes, with Accept and Dismiss; its heading has the id `proposals-title`. */
  proposals?: ReactNode
  /** The Coding with AI section (`CodingSwitch.tsx`), shown before Claude's own copy. */
  coding?: ReactNode
  /** The task layouts section (`LayoutsEditor.tsx`), shown whether the extras are on or not. */
  layouts?: ReactNode
  /** The id of a section's heading to open the page at, for example `proposals-title`. */
  jumpTo?: string
  children?: ReactNode
}

export function SettingsView(props: SettingsViewProps): JSX.Element
```

## Rules
- **heading**: a `<section aria-labelledby="view-title" className="settings-page">` with `<h1 id="view-title">` reading `Settings`.
- **section-menu** ("Tidy up the settings page with a menu for different sections"): straight after the `<h1>`, a `<nav className="settings-menu" aria-label="Settings sections">` holding a `<ul>` with one `<li>` per section shown, in page order, each a `<button type="button" className="secondary">` with the section's name: `Where your tasks are saved` (`store-title`), `Coding with AI` (`coding-title`, only when `coding` is given), `Claude's own copy` (`claude-copy-title`, only when `claude` is given), `Proposed changes` (`proposals-title`, only when `proposals` is given), `Planning extras` (`extras-title`), `Custom fields` (`fields-title`) and `Task layouts` (`layouts-title`, both only when `layouts` is given), `Code links` (`code-title`, only when `onRepo` is given), `Ordering` (`ordering-title`, only when `onMoveButtons` is given), and `AI helper` (`ai-title`). Clicking one calls a module-level `jump(id)`, which gives the heading with that id `tabIndex = -1` and focuses it, which scrolls it into view; no link, so the page's address stays the same.
- **sections** ("Make settings a consistent ui"): each of this file's sections (storage, Planning extras with its children, Code links, Ordering, AI helper) is a `<section aria-labelledby="<id>">` straight inside the page whose first child is its `<h2 id="<id>">`, with the ids above.
- **storage**: the storage section holds `<h2 id="store-title">` reading `Where your tasks are saved`, then `<StoreChoices things="tasks" storeLabel={props.storeLabel} canUseFolder={props.canUseFolder} onUseBrowser={props.onUseBrowser} onUseFolder={props.onUseFolder} onUseDrive={props.onUseDrive} />`, which holds the `Saved in:` line, the paragraphs about each place and the storage buttons in a `<div className="choices">` (Use OneDrive among them when the app offers it). This file writes none of that text itself.
- **coding** ("Planner: a setting that turns on coding with AI"): `coding`, when given, comes straight after the storage section.
- **claude**: `claude`, when given, comes straight after `coding` and before `proposals` and `Planning extras` (#361 (Planner: merge Claude's own copy of the file, in a folder or in Drive)).
- **proposals** ("Let Claude propose a change to settings, layouts or saved searches, which you accept in the app"): `proposals`, when given, comes straight after `claude`.
- **extras**: `<h2 id="extras-title">` reading `Planning extras`; an `<input type="checkbox" id="extras">` checked when `extras` is true, whose change calls `onExtras` with the new checked value, and a visible `<label htmlFor="extras">` reading `Show areas, priorities and Focus plans`, then, after the checkbox row, a `<p>` reading `This also shows a task's size and token boxes in its details, and the Focus plan that is running at the top of the menu.` Then `children` (the areas editor), only when `extras` is true. The checkbox and its label sit together, box first, in one `<div className="check">`, so the whole row is at least 44px tall and the label is beside the box.
- **layouts**: `layouts`, when given, comes after the Planning extras section and before Code links, and shows whether `extras` is on or off (Planner: named task screen layouts you can switch).
- **code-links** ("Planner: link a task's spec cards and branch"): when `onRepo` is given, a `<section aria-labelledby="code-title">` with `<h2 id="code-title">` reading `Code links` comes after `layouts` and before Ordering. It has a `<p>` reading `With the planning extras on, a task's details have Spec cards and Branch. Name the repository they are in, on GitHub (owner/name, or its address) or Azure DevOps (its address), and each card and the branch becomes a link that opens it.`, then a `<form className="repo-form">` with `<label htmlFor="repo">` reading `Repository`, `<input id="repo" type="text" autoComplete="off" placeholder="owner/name">` starting with `repo` (as `defaultValue`, `''` when missing), and a submit button `Save repository`. Submitting prevents the page reload and calls `onRepo(text)` with the box's text; when it returns true, a `<p role="status">` reads `Repository removed.` for blank text and `Repository saved.` otherwise; when false the status is cleared. No `required` attribute.
- **ordering**: when `onMoveButtons` is given, an Ordering section comes after Code links and before `AI helper (optional)` ("Remove order arrows from steps as they are now sortable"): `<h2 id="ordering-title">` reading `Ordering`; then `<div className="check">` holding `<input type="checkbox" id="move-buttons">`, checked when `moveButtons` is true, whose change calls `onMoveButtons` with the new checked value (`props.onMoveButtons?.(e.target.checked)`), and `<label htmlFor="move-buttons">` reading `Show move up and down buttons`; then a `<p>` reading `Tasks and steps can be dragged into order. These buttons move them one place at a time, without dragging.` It is off until ticked.
- **gemini**: `<h2 id="ai-title">` reading `AI helper (optional)`; a `<p>` reading `Optional, and safe to ignore: everything else works without it. A Gemini key lets Planner suggest the steps for a task, using everything in the task, and the rest of its list if you choose. To get a free key, go to aistudio.google.com, sign in with a Google account, choose Get API key, then copy the key and paste it below. It is sent only to Google.`; then the shared `<GeminiKeyForm hasGeminiKey={props.hasGeminiKey} onGeminiKey={props.onGeminiKey} keyInputId="gemini-key" removeClassName="danger" />` ("Planner: use the shared Gemini key form on Planner's Settings page"). The form holds the `Your Gemini key` box, where the key will be kept, the `Keep the key after this visit` tick box, Save key with its status lines, and Remove key.
- **remove-key**: Remove key is in `GeminiKeyForm`, shown when `hasGeminiKey`, with `className="danger"` like the other delete buttons.
- **jump-to** ("Planner: show a notice outside Settings when Claude has proposed a change"): the optional prop `jumpTo`, a heading's id, focuses that heading on first show and whenever it changes, with `useEffect(() => { if (jumpTo !== undefined) jump(jumpTo) }, [jumpTo])`, as the section menu does.

## Shape
The storage section, exactly:
```tsx
      <section aria-labelledby="store-title">
        <h2 id="store-title">Where your tasks are saved</h2>
        <StoreChoices things="tasks" storeLabel={props.storeLabel} canUseFolder={props.canUseFolder}
          onUseBrowser={props.onUseBrowser} onUseFolder={props.onUseFolder} onUseDrive={props.onUseDrive} />
      </section>
      {props.coding}
      {props.claude}
      {props.proposals}
```

## Out of scope
Checking the key works, picking the folder or signing in (the parent does that), the storage wording (`StoreChoices`).

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { GeminiKeyForm } from '../shared/GeminiKeyForm.tsx'
import type { JSX, ReactNode } from 'react'
=======
import { GeminiKeyForm } from '../shared/GeminiKeyForm.tsx'
import { StoreChoices } from '../shared/StoreChoices.tsx'
import type { JSX, ReactNode } from 'react'
>>>>>>> REPLACE
<<<<<<< SEARCH
      <h2 id="store-title">Where your tasks are saved</h2>
      <p>Saved in: <strong>{props.storeLabel}</strong></p>
      <p>This browser keeps tasks on this device only. A folder you choose can be inside OneDrive, Dropbox or Google Drive for desktop, so your tasks sync to your other computers. The folder is remembered, so you choose it once. If the browser needs your OK to open it again, press Open the folder in the notice at the top. Google Drive keeps them in your own Drive, so your phone and your computers share them. This choice is for all the apps.</p>
      
      <div className="choices">
        <button type="button" onClick={props.onUseBrowser}>Keep in this browser</button>
        {props.canUseFolder && <button type="button" onClick={props.onUseFolder}>Use a folder</button>}
        {props.onUseDrive !== null && <button type="button" onClick={props.onUseDrive}>Use Google Drive</button>}
      </div>
      </section>
      
      {props.coding}
=======
        <h2 id="store-title">Where your tasks are saved</h2>
        <StoreChoices things="tasks" storeLabel={props.storeLabel} canUseFolder={props.canUseFolder}
          onUseBrowser={props.onUseBrowser} onUseFolder={props.onUseFolder} onUseDrive={props.onUseDrive} />
      </section>
      {props.coding}
>>>>>>> REPLACE
```
