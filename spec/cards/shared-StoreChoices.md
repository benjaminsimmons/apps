# shared StoreChoices.tsx

**File:** `src/shared/StoreChoices.tsx`
**Tests:** `tests/shared-StoreChoices.test.tsx`
**Depends on:** `src/shared/oneDriveChoice.ts`

## Purpose
The part of every Settings page that says where things are saved and offers the choices: this browser, a folder,
Google Drive and OneDrive. On an iPhone or iPad, where a folder cannot be used, it says how to keep a copy in the Files app.
Planner's and the other apps' Settings pages both show this one file, under their own heading.

## Interface
```ts
import type { JSX } from 'react'

export interface StoreChoicesProps {
  /** The app's things, plural and in lower case, for example `tasks`. */
  things: string
  storeLabel: string
  canUseFolder: boolean
  onUseBrowser: () => void
  onUseFolder: () => void
  /** Null when Google Drive cannot be used; the button is then hidden. */
  onUseDrive: (() => void) | null
}

export function StoreChoices(props: StoreChoicesProps): JSX.Element
```

## Rules
- **saved-in**: first, a `<p>` reading `Saved in: ` then `<strong>` with `storeLabel`.
- **storage-text**: then a `<p>` reading `This browser keeps ` + `things` + ` on this device only. A folder you choose can be inside OneDrive, Dropbox or Google Drive for desktop, so your ` + `things` + ` sync to your other computers. The folder is remembered, so you choose it once. If the browser needs your OK to open it again, press Open the folder in the notice at the top. Google Drive keeps them in your own Drive, so your phone and your computers share them. This choice is for all the apps.`
- **onedrive-text**: then, only when `useContext(OneDriveChoiceContext)` is not null, a `<p>` reading `OneDrive keeps them in the apps' own folder in your OneDrive, so your iPhone and your computers share them. You sign in with your Microsoft account.`
- **no-folder**: then, only when `canUseFolder` is false, a `<p>` reading `This browser cannot use a folder, as on an iPhone or iPad. To keep a copy of your ` + `things` + ` in the Files app, press Download backup on Import and export: it goes to Downloads in Files, and from there you can move it to On My iPhone or OneDrive. Restore a backup there brings it back.`
- **choices**: last, a `<div className="choices">` with `type="button"` buttons in this order: `Keep in this browser` (calls `onUseBrowser`), `Use a folder` (calls `onUseFolder`, only when `canUseFolder`), `Use Google Drive` (calls `onUseDrive`, only when it is not null), and `Use OneDrive` (calls the context's function, only when it is not null).
- **fragment**: everything is in one fragment, with no heading and no wrapper, so each Settings page keeps its own `<h2>` and section.

## Shape
```tsx
import { useContext, type JSX } from 'react'
import { OneDriveChoiceContext } from './oneDriveChoice.ts'

export function StoreChoices(props: StoreChoicesProps): JSX.Element {
  const onUseOneDrive = useContext(OneDriveChoiceContext)
  const t = props.things
  return (
    <>
      <p>Saved in: <strong>{props.storeLabel}</strong></p>
      <p>{'This browser keeps ' + t + ' on this device only. A folder you choose can be inside OneDrive, Dropbox or Google Drive for desktop, so your ' + t + ' sync to your other computers. The folder is remembered, so you choose it once. If the browser needs your OK to open it again, press Open the folder in the notice at the top. Google Drive keeps them in your own Drive, so your phone and your computers share them. This choice is for all the apps.'}</p>
      {onUseOneDrive !== null && <p>{"OneDrive keeps them in the apps' own folder in your OneDrive, so your iPhone and your computers share them. You sign in with your Microsoft account."}</p>}
      {!props.canUseFolder && <p>{'This browser cannot use a folder, as on an iPhone or iPad. To keep a copy of your ' + t + ' in the Files app, press Download backup on Import and export: it goes to Downloads in Files, and from there you can move it to On My iPhone or OneDrive. Restore a backup there brings it back.'}</p>}
      <div className="choices">
        <button type="button" onClick={props.onUseBrowser}>Keep in this browser</button>
        {props.canUseFolder && <button type="button" onClick={props.onUseFolder}>Use a folder</button>}
        {props.onUseDrive !== null && <button type="button" onClick={props.onUseDrive}>Use Google Drive</button>}
        {onUseOneDrive !== null && <button type="button" onClick={onUseOneDrive}>Use OneDrive</button>}
      </div>
    </>
  )
}
```
Each text is one string, so each paragraph's text is exactly the sentence in the Rules.

## Out of scope
Signing in, picking the folder (the app does both), and the backup buttons themselves (each app's Import and export page).

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { useContext, type JSX } from 'react'
import { OneDriveChoiceContext } from './oneDriveChoice.ts'

export interface StoreChoicesProps {
  /** The app's things, plural and in lower case, for example `tasks`. */
  things: string
  storeLabel: string
  canUseFolder: boolean
  onUseBrowser: () => void
  onUseFolder: () => void
  /** Null when Google Drive cannot be used; the button is then hidden. */
  onUseDrive: (() => void) | null
}

/** Where things are saved and the choices, shared by every Settings page. */
export function StoreChoices(props: StoreChoicesProps): JSX.Element {
  const onUseOneDrive = useContext(OneDriveChoiceContext)
  const t = props.things
  return (
    <>
      <p>Saved in: <strong>{props.storeLabel}</strong></p>
      <p>{'This browser keeps ' + t + ' on this device only. A folder you choose can be inside OneDrive, Dropbox or Google Drive for desktop, so your ' + t + ' sync to your other computers. The folder is remembered, so you choose it once. If the browser needs your OK to open it again, press Open the folder in the notice at the top. Google Drive keeps them in your own Drive, so your phone and your computers share them. This choice is for all the apps.'}</p>
      {onUseOneDrive !== null && <p>{"OneDrive keeps them in the apps' own folder in your OneDrive, so your iPhone and your computers share them. You sign in with your Microsoft account."}</p>}
      {!props.canUseFolder && <p>{'This browser cannot use a folder, as on an iPhone or iPad. To keep a copy of your ' + t + ' in the Files app, press Download backup on Import and export: it goes to Downloads in Files, and from there you can move it to On My iPhone or OneDrive. Restore a backup there brings it back.'}</p>}
      <div className="choices">
        <button type="button" onClick={props.onUseBrowser}>Keep in this browser</button>
        {props.canUseFolder && <button type="button" onClick={props.onUseFolder}>Use a folder</button>}
        {props.onUseDrive !== null && <button type="button" onClick={props.onUseDrive}>Use Google Drive</button>}
        {onUseOneDrive !== null && <button type="button" onClick={onUseOneDrive}>Use OneDrive</button>}
      </div>
    </>
  )
}
```
