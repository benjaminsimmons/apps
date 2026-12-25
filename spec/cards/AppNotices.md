# AppNotices.tsx

**File:** `src/AppNotices.tsx`
**Tests:** `tests/AppNotices.test.tsx`
**Depends on:** `src/shared/edition.ts`, `src/shared/pwaUpdate.ts`, `src/shared/savedFolder.ts`, `src/appConfig.ts`

## Purpose
The lines above every page: the test version's banner, and what needs doing about saving or a new version.

## Interface
```ts
import type { JSX } from 'react'

export interface AppNoticesProps {
  reconnect: boolean
  oneDriveReconnect: boolean
  folderAsk: boolean
  /** A line to show once, or `''`. */
  notice: string
  onUseDrive: () => void
  /** Null when OneDrive is not set up; its notice then never shows. */
  onUseOneDrive: (() => void) | null
  onOpenFolder: () => void
  onDismiss: () => void
}

export function AppNotices(props: AppNoticesProps): JSX.Element
```

## Rules
- **test-banner**: in the test version (`EDITION.test`), first comes `<p className="edition-banner">` reading `Test version. What you save here is kept apart from the main version.`; the main version shows nothing extra. Everything is in one fragment, in the order of these rules.
- **reconnect**: while `reconnect` is true, `<div role="alert" className="notice">` with `<p>` reading `DRIVE_RECONNECT` and `<button type="button">Reconnect Google Drive</button>` that calls `onUseDrive`.
- **onedrive-reconnect**: while `oneDriveReconnect` is true and `onUseOneDrive` is not null, `<div role="alert" className="notice">` with `<p>` reading `ONEDRIVE_RECONNECT` (from `appConfig.ts`) and `<button type="button">Reconnect OneDrive</button>` that calls `onUseOneDrive`.
- **folder**: while `folderAsk` is true, `<div role="alert" className="notice">` with `<p>` reading `FOLDER_REOPEN` and `<button type="button">Open the folder</button>` that calls `onOpenFolder`.
- **update**: `updateWaiting` starts as `useState(updateReady)`, and an effect run once sets it true through `onUpdateReady` (returning its stop function). While it is true, `<div role="status" className="notice">` with `<p>` reading `UPDATE_READY` and `<button type="button">Reload</button>` that calls `reloadToUpdate`.
- **notice**: when `notice` is not `''`, `<div role="status" className="notice">` holding a `<p>` with the text and a `<button type="button">Dismiss</button>` that calls `onDismiss()` and then moves the keyboard to the page's `main` with `document.getElementById('main')?.focus()`, so it is not lost when the button goes.

## Out of scope
Deciding when each shows, except for a new version, which this file listens for itself.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { DRIVE_RECONNECT } from './appConfig.ts'
=======
import { DRIVE_RECONNECT, ONEDRIVE_RECONNECT } from './appConfig.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
  reconnect: boolean
  folderAsk: boolean
=======
  reconnect: boolean
  oneDriveReconnect: boolean
  folderAsk: boolean
>>>>>>> REPLACE
<<<<<<< SEARCH
  onUseDrive: () => void
  onOpenFolder: () => void
=======
  onUseDrive: () => void
  /** Null when OneDrive is not set up; its notice then never shows. */
  onUseOneDrive: (() => void) | null
  onOpenFolder: () => void
>>>>>>> REPLACE
<<<<<<< SEARCH
          <button type="button" onClick={props.onUseDrive}>Reconnect Google Drive</button>
        </div>
=======
          <button type="button" onClick={props.onUseDrive}>Reconnect Google Drive</button>
        </div>
      )}
      {props.oneDriveReconnect && props.onUseOneDrive !== null && (
        <div role="alert" className="notice">
          <p>{ONEDRIVE_RECONNECT}</p>
          <button type="button" onClick={props.onUseOneDrive}>Reconnect OneDrive</button>
        </div>
>>>>>>> REPLACE
```
