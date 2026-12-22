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
- **code-links** ("Planner: link a task's spec cards and branch"): when `onRepo` is given, a `<section aria-labelledby="code-title">` with `<h2 id="code-title">` reading `Code links` comes before Ordering (and is in the section menu as `Code links`, before `Ordering`). It has a `<p>` reading `With the planning extras on, a task's details have Spec cards and Branch. Name the repository they are in, on GitHub (owner/name, or its address) or Azure DevOps (its address), and each card and the branch becomes a link that opens it.`, then a `<form className="repo-form">` with `<label htmlFor="repo">` reading `Repository`, `<input id="repo" type="text" autoComplete="off" placeholder="owner/name">` starting with `repo`, and a submit button `Save repository`. Submitting calls `onRepo(text)`; when it returns true, a `<p role="status">` reads `Repository removed.` for blank text and `Repository saved.` otherwise.
- **proposals** ("Let Claude propose a change to settings, layouts or saved searches, which you accept in the app"): an optional `proposals?: ReactNode` comes straight after `claude`; when given, the section menu has `Proposed changes` ("Allow Gemini to alter settings") (heading id `proposals-title`) after `Claude's own copy`.
- **jump-to** ("Planner: show a notice outside Settings when Claude has proposed a change"): the optional prop `jumpTo`, a heading's id, focuses that heading on first show and whenever it changes, as the section menu does.

- **coding** ("Planner: a setting that turns on coding with AI"): an optional `coding?: ReactNode` prop, the Coding with AI section, drawn just before `claude`; when given, the menu has "Coding with AI" (heading id `coding-title`) straight after "Where your tasks are saved".
## Out of scope
Checking the key works, picking the folder (the parent does that).

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
  proposals?: ReactNode
  /** The task layouts section (`LayoutsEditor.tsx`), shown whether the extras are on or not. */
=======
  proposals?: ReactNode
  /** The Coding with AI section (`CodingSwitch.tsx`), shown before Claude's own copy ("Planner: a setting that turns on coding with AI"). */
  coding?: ReactNode
  /** The task layouts section (`LayoutsEditor.tsx`), shown whether the extras are on or not. */
>>>>>>> REPLACE
<<<<<<< SEARCH
  // Each section's name in the menu and the id of its heading; the Claude, custom fields and task layouts headings come from their own files.
=======
  // Each section's name in the menu and the id of its heading; the Coding with AI, Claude, custom fields and task layouts headings come from their own files.
>>>>>>> REPLACE
<<<<<<< SEARCH
    ['Where your tasks are saved', 'store-title'],
    ...(props.claude !== undefined ? [["Claude's own copy", 'claude-copy-title'] as [string, string]] : []),
=======
    ['Where your tasks are saved', 'store-title'],
    ...(props.coding !== undefined ? [['Coding with AI', 'coding-title'] as [string, string]] : []),
    ...(props.claude !== undefined ? [["Claude's own copy", 'claude-copy-title'] as [string, string]] : []),
>>>>>>> REPLACE
<<<<<<< SEARCH
      
      {props.claude}
=======
      
      {props.coding}
      {props.claude}
>>>>>>> REPLACE
```
