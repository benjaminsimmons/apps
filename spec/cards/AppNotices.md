# AppNotices.tsx

**File:** `src/AppNotices.tsx`
**Tests:** `tests/AppNotices.test.tsx`
**Depends on:** `src/shared/edition.ts`, `src/shared/pwaUpdate.ts`, `src/shared/savedFolder.ts`, `src/appConfig.ts`

## Purpose
The lines above every page: the test version's banner, and what needs doing about saving or a new version.

## Interface
```ts
export interface AppNoticesProps {
  reconnect: boolean
  folderAsk: boolean
  /** A line to show once, or `''`. */
  notice: string
  onUseDrive: () => void
  onOpenFolder: () => void
  onDismiss: () => void
}

export function AppNotices(props: AppNoticesProps): JSX.Element
```

## Rules
- **reconnect**: while the reconnect notice is on (from the start when Drive is the chosen storage and `savedToken(...)` is `''`, or once `getToken` finds no token), the page shows `<div role="alert" className="notice">` with `<p>` reading `DRIVE_RECONNECT` and `<button type="button">Reconnect Google Drive</button>` that calls `onUseDrive`.
- **notice**: any other notice shows in a `<div role="status" className="notice">` holding a `<p>` with the text and a `<button type="button">Dismiss</button>` that clears it and then moves the keyboard to the page's `main` with `document.getElementById('main')?.focus()`, so it is not lost when the button goes.
- **update**: `updateWaiting` starts as `updateReady()`, and an effect run once sets it true through `onUpdateReady` (returning its stop function). While it is true, straight after the reconnect notice, the page shows `<div role="status" className="notice">` with `<p>` reading `UPDATE_READY` and `<button type="button">Reload</button>` that calls `reloadToUpdate`.
- **test-banner**: in the test version, every page starts with `<p className="edition-banner">` reading `Test version. What you save here is kept apart from the main version.`, placed before the page in a fragment; the main version shows nothing extra.

## Out of scope
Deciding when each shows, except for a new version, which this file listens for itself.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { useEffect, useState } from 'react'
import type { JSX } from 'react'
import { EDITION } from './shared/edition.ts'
import { onUpdateReady, reloadToUpdate, updateReady, UPDATE_READY } from './shared/pwaUpdate.ts'
import { FOLDER_REOPEN } from './shared/savedFolder.ts'
import { DRIVE_RECONNECT } from './appConfig.ts'

export interface AppNoticesProps {
  reconnect: boolean
  folderAsk: boolean
  /** A line to show once, or `''`. */
  notice: string
  onUseDrive: () => void
  onOpenFolder: () => void
  onDismiss: () => void
}

/** The lines above every page: the test version's banner, and what needs doing about saving or a new version. */
export function AppNotices(props: AppNoticesProps): JSX.Element {
  const [updateWaiting, setUpdateWaiting] = useState(updateReady)
  useEffect(() => onUpdateReady(() => setUpdateWaiting(true)), [])
  return (
    <>
      {EDITION.test && <p className="edition-banner">Test version. What you save here is kept apart from the main version.</p>}
      {props.reconnect && (
        <div role="alert" className="notice">
          <p>{DRIVE_RECONNECT}</p>
          <button type="button" onClick={props.onUseDrive}>Reconnect Google Drive</button>
        </div>
      )}
      {props.folderAsk && (
        <div role="alert" className="notice">
          <p>{FOLDER_REOPEN}</p>
          <button type="button" onClick={props.onOpenFolder}>Open the folder</button>
        </div>
      )}
      {updateWaiting && (
        <div role="status" className="notice">
          <p>{UPDATE_READY}</p>
          <button type="button" onClick={reloadToUpdate}>Reload</button>
        </div>
      )}
      {props.notice !== '' && (
        <div role="status" className="notice">
          <p>{props.notice}</p>
          <button type="button" onClick={() => { props.onDismiss(); document.getElementById('main')?.focus() }}>Dismiss</button>
        </div>
      )}
    </>
  )
}
```
