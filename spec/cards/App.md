# App.tsx

**File:** `src/App.tsx`
**Tests:** `tests/App.test.tsx`
**Depends on:** `src/shared/edition.ts`, `src/shared/router.ts`, `src/shared/storage.ts`, `src/shared/folderStore.ts`, `src/shared/driveStore.ts`, `src/shared/googleAuth.ts`, `src/planner/PlannerApp.tsx`, `src/trip/TripApp.tsx`, `src/home/Launcher.tsx`, `src/home/PrivacyPage.tsx`

## Purpose
The shell for every app: reads the web address after `#`, shows the home page, an app, or the privacy page,
and holds the choices shared by all apps: where data is saved and the optional Gemini key.

## Interface
```ts
import type { JSX } from 'react'
import { EDITION } from './shared/edition.ts'

/** 'apps:gemini-key' in the main version, 'apps-test:gemini-key' in the test version. */
export const GEMINI_KEY = EDITION.prefix + 'gemini-key'
/** The Google sign-in client for Google Drive. Empty until the owner sets one up. */
export const GOOGLE_CLIENT_ID = ''
export const DRIVE_NOT_READY = 'Google Drive is not ready yet: it needs a one-time setup by the people who run these apps. Until then, keep your tasks in this browser or in a folder.'

export function App(): JSX.Element
```

## Rules
- **route**: the address is read with `useSyncExternalStore`, using a module-level `subscribe` function that listens for `hashchange` on `window`, and `() => window.location.hash`; the route is `parseHash(hash)`.
- **pages**: route app `planner` shows `PlannerApp`; `trip` shows `TripApp`; `privacy` shows `PrivacyPage`; anything else shows `Launcher`.
- **trip-props**: `TripApp` gets the same `store`, `route`, `canUseFolder`, `onUseBrowser`, `onUseFolder`, `onUseDrive` (null while `GOOGLE_CLIENT_ID` is `''`), `geminiKey`, `onGeminiKey`, `go` and `fetchFn` as `PlannerApp`. Each app keeps its own file in the chosen storage (`planner.json`, `trip.json`), so they share the storage choice and the Gemini key but never each other's data.
- **title**: an effect sets `document.title` to `Planner` for the Planner, `Trip planner` for the Trip planner, `Privacy` for the privacy page, and `Apps` otherwise. In the test version (`EDITION.test`) the title starts with `EDITION.label + ' - '`, for example `Test version - Planner`.
- **store**: the store starts as `browserStore(window.localStorage, EDITION.prefix)`. `onUseBrowser` sets a new `browserStore(window.localStorage, EDITION.prefix)`. `onUseFolder` calls `showDirectoryPicker({ mode: 'readwrite' })` on `window` (typed as `window as unknown as { showDirectoryPicker(options: { mode: 'readwrite' }): Promise<FolderHandleLike> }`) and, when it resolves, sets `folderStore(handle)`; a cancelled pick changes nothing. `canUseFolder` is `canPickFolder(window)`.
- **drive**: `onUseDrive` shows `DRIVE_NOT_READY` in a `<div role="status" className="notice">` holding a `<p>` with the text and a `<button type="button">Dismiss</button>` that clears the notice (the notice floats over the bottom of the screen, so it must be closable) when `GOOGLE_CLIENT_ID` is empty or `window.google` is missing. Otherwise it sets `driveStore(fetchFn, googleTokenGetter(window.google, GOOGLE_CLIENT_ID, DRIVE_SCOPE, () => Date.now()))`.
- **drive-hidden**: while `GOOGLE_CLIENT_ID` is `''`, `PlannerApp` gets `onUseDrive={null}`, so Settings shows no Google Drive button; once it is set, it gets `onUseDrive`.
- **test-banner**: in the test version, every page starts with `<p className="edition-banner">` reading `Test version. What you save here is kept apart from the main version.`, placed before the page in a fragment, exactly as in the Shape; the main version shows nothing extra.
- **test-edition**: in the test version, `GEMINI_KEY` is `'apps-test:gemini-key'`, every `browserStore` uses `EDITION.prefix`, and the title starts with `Test version - `, so nothing it saves touches the main version's data.
- **imports**: the file's imports are exactly these lines, and no others; never declare your own shape for Google or for a folder, use `GoogleLike` and `FolderHandleLike` as imported:
  `import { useState, useEffect, useMemo, useSyncExternalStore } from 'react'`,
  `import type { JSX } from 'react'`,
  `import { EDITION } from './shared/edition.ts'`,
  `import { parseHash } from './shared/router.ts'`,
  `import { browserStore, type TextStore } from './shared/storage.ts'`,
  `import { folderStore, canPickFolder, type FolderHandleLike } from './shared/folderStore.ts'`,
  `import { driveStore, type FetchLike } from './shared/driveStore.ts'`,
  `import { googleTokenGetter, DRIVE_SCOPE, type GoogleLike } from './shared/googleAuth.ts'`,
  `import { PlannerApp } from './planner/PlannerApp.tsx'`,
  `import { TripApp } from './trip/TripApp.tsx'`,
  `import { Launcher } from './home/Launcher.tsx'`,
  `import { PrivacyPage } from './home/PrivacyPage.tsx'`.
  The two window shapes are exactly `interface PickerWindow { showDirectoryPicker(options: { mode: 'readwrite' }): Promise<FolderHandleLike> }` and `interface GoogleWindow { google?: GoogleLike }`.
- **gemini-key**: the key starts as `window.localStorage.getItem(GEMINI_KEY) ?? ''`. `onGeminiKey(key)` stores it under `GEMINI_KEY`, or removes that item when `key` is `''`, and updates the state.
- **props**: `PlannerApp` also gets `appUrl` `window.location.origin + window.location.pathname`, `go` that sets `window.location.hash`, and `fetchFn`, the module-level function in the Shape.

## Shape
```tsx
interface PickerWindow { showDirectoryPicker(options: { mode: 'readwrite' }): Promise<FolderHandleLike> }
interface GoogleWindow { google?: GoogleLike }

function subscribe(onChange: () => void): () => void {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}
function readHash(): string {
  return window.location.hash
}

export function App(): JSX.Element {
  // The snapshot must be the hash string: a new route object on every read loops forever.
  const hash = useSyncExternalStore(subscribe, readHash)
  const route = useMemo(() => parseHash(hash), [hash])
  const [store, setStore] = useState<TextStore>(() => browserStore(window.localStorage, EDITION.prefix))
  const [geminiKey, setGeminiKey] = useState(() => window.localStorage.getItem(GEMINI_KEY) ?? '')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    const name = route.app === 'planner' ? 'Planner' : route.app === 'trip' ? 'Trip planner' : route.app === 'privacy' ? 'Privacy' : 'Apps'
    document.title = EDITION.test ? EDITION.label + ' - ' + name : name
  }, [route.app])

  const onUseBrowser = () => { setNotice(''); setStore(browserStore(window.localStorage, EDITION.prefix)) }
  const onUseFolder = () => {
    ;(window as unknown as PickerWindow).showDirectoryPicker({ mode: 'readwrite' }).then(
      (handle) => { setNotice(''); setStore(folderStore(handle)) },
      () => undefined,
    )
  }
  const onUseDrive = () => {
    const google = (window as unknown as GoogleWindow).google
    if (GOOGLE_CLIENT_ID === '' || google === undefined) { setNotice(DRIVE_NOT_READY); return }
    setNotice('')
    setStore(driveStore(fetchFn, googleTokenGetter(google, GOOGLE_CLIENT_ID, DRIVE_SCOPE, () => Date.now())))
  }
  // onGeminiKey as described in the rules; go sets window.location.hash
  // The return wraps the page: <>{EDITION.test && <p className="edition-banner">Test version. What you save here is kept apart from the main version.</p>}{page}{notice…}</>

  let page: JSX.Element
  if (route.app === 'planner') page = <PlannerApp store={store} route={route} ... />
  else if (route.app === 'trip') page = <TripApp store={store} route={route} ... />
  else if (route.app === 'privacy') page = <PrivacyPage />
  else page = <Launcher />
  return (
    <>
      {notice !== '' && (
        <div role="status" className="notice">
          <p>{notice}</p>
          <button type="button" onClick={() => setNotice('')}>Dismiss</button>
        </div>
      )}
      {page}
    </>
  )
}
```
`fetchFn` is made once at module level, calling fetch only when used: `const fetchFn: FetchLike = (url, init) => window.fetch(url, init)`. No `any` anywhere.

## Out of scope
Other apps, service worker registration (the build adds it).
