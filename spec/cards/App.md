# App.tsx

**File:** `src/App.tsx`
**Tests:** `tests/App.test.tsx`
**Depends on:** `src/shared/version.ts`, `src/shared/changelog.ts`, `src/home/ChangeLogPage.tsx`, `src/shared/userSettings.ts`, `src/shared/edition.ts`, `src/shared/router.ts`, `src/shared/storage.ts`, `src/shared/folderStore.ts`, `src/shared/savedFolder.ts`, `src/shared/driveStore.ts`, `src/shared/googleAuth.ts`, `src/shared/driveSignIn.ts`, `src/planner/PlannerApp.tsx`, `src/trip/TripApp.tsx`, `src/menu/MenuApp.tsx`, `src/exercise/ExerciseApp.tsx`, `src/home/Launcher.tsx`, `src/home/PrivacyPage.tsx`

## Purpose
The shell for every app: reads the web address after `#`, shows the home page, an app, or the privacy page,
and holds the choices shared by all apps: where data is saved and the optional Gemini key.

## Interface
```ts
import type { JSX } from 'react'
import { EDITION } from './shared/edition.ts'

/** 'apps:gemini-key' in the main version, 'apps-test:gemini-key' in the test version. */
export const GEMINI_KEY = EDITION.prefix + 'gemini-key'
/** The Google sign-in client for Google Drive (the Google Cloud project "Apps"). Public by design, not a secret. */
export const GOOGLE_CLIENT_ID = '840422606157-jgehf3berpq98g851bgmlinvfja8jieh.apps.googleusercontent.com'
export const DRIVE_RECONNECT = 'Your Google Drive sign-in has run out. Sign in again to keep saving there.'
export const DRIVE_SIGN_IN_FAILED = 'Google Drive sign-in did not finish, so your data stays where it was.'
/** Leaving the page for Google's sign-in. An object, so tests can replace `to`. */
export const nav: { to(url: string): void } = { to: (url) => window.location.assign(url) }

/** The developer's own key from `.env.local`, on the local dev server only; `''` in a production build. */
export function devGeminiKey(): string
export function App(): JSX.Element
```

## Rules
- **route**: the address is read with `useSyncExternalStore`, using a module-level `subscribe` function that listens for `hashchange` on `window`, and `() => window.location.hash`; the route is `parseHash(hash)`.
- **pages**: route app `planner` shows `PlannerApp`; `trip` shows `TripApp`; `menu` shows `MenuApp`; `exercise` shows `ExerciseApp`; `privacy` shows `PrivacyPage`; `install` shows `<InstallPage />`; `changes` shows `<ChangeLogPage test={EDITION.test} releases={RELEASES} />` (#272 (Apps: a change log page, filtered by app or showing all)); anything else shows `Launcher`.
- **trip-props**: `TripApp` gets the same `store`, `route`, `canUseFolder`, `onUseBrowser`, `onUseFolder`, `onUseDrive`, `geminiKey`, `onGeminiKey`, `go` and `fetchFn` as `PlannerApp`. Each app keeps its own file in the chosen storage (`planner.json`, `trip.json`), so they share the storage choice and the Gemini key but never each other's data.
- **menu-props**: `MenuApp` gets the same `store`, `route`, `canUseFolder`, `onUseBrowser`, `onUseFolder`, `onUseDrive`, `geminiKey`, `onGeminiKey`, `go` and `fetchFn` as `TripApp`, and nothing else (it makes its own listener). It keeps its own file, `menu.json`, in the chosen storage, so it shares the storage choice and the Gemini key with the other apps but never their data.
- **exercise-props**: `ExerciseApp` gets the same `store`, `route`, `canUseFolder`, `onUseBrowser`, `onUseFolder`, `onUseDrive`, `geminiKey`, `onGeminiKey`, `go` and `fetchFn` as `MenuApp`, and nothing else. It keeps its own file, `exercise.json`, in the chosen storage, so it shares the storage choice and the Gemini key with the other apps but never their data.
- **title**: an effect sets `document.title` to `Planner` for the Planner, `Trip planner` for the Trip planner, `Menu planner` for the Menu planner, `Exercise planner` for the Exercise planner, `Privacy` for the privacy page, `What changed` for the change log, `Install as an app` for the install page, and `Apps` otherwise. The same effect calls `setInstallLinks(document, route.app, EDITION.test)`, so installing from an app gives that app's own icon and name (#277 (Apps: polish installing as an app (names, install help, each app installable on its own))). In the test version (`EDITION.test`) the title starts with `EDITION.label + ' - '`, for example `Test version - Planner`.
- **store**: the store starts as `driveFor()` when `window.localStorage.getItem(EDITION.prefix + STORAGE_ITEM)` is `'drive'`, otherwise as `browserStore(window.localStorage, EDITION.prefix)`. `onUseBrowser` and `onUseFolder` (once a folder is picked) remove that item and clear the reconnect notice. `onUseBrowser` sets a new `browserStore(window.localStorage, EDITION.prefix)`. `onUseFolder` calls `showDirectoryPicker({ mode: 'readwrite' })` on `window` (typed as `window as unknown as { showDirectoryPicker(options: { mode: 'readwrite' }): Promise<FolderHandleLike> }`) and, when it resolves, sets `folderStore(handle)`; a cancelled pick changes nothing. `canUseFolder` is `canPickFolder(window)`.
- **drive**: `onUseDrive` clears the notice and calls `nav.to(signInUrl(GOOGLE_CLIENT_ID, window.location.origin + window.location.pathname, SIGN_IN_SCOPE, state))`, where `SIGN_IN_SCOPE` (exported) is `DRIVE_SCOPE + ' ' + APPDATA_SCOPE`, where `state` is `window.location.hash`, or `'#/'` when that is `''`. The whole page goes to Google; no pop-up is used.
- **drive-shown**: `PlannerApp`, `TripApp`, `MenuApp` and `ExerciseApp` get `onUseDrive`, so each Settings page shows `Use Google Drive`.
- **sign-in-reply**: the first hook in `App` is `useState(takeSignInReply)`, before the address is read. `takeSignInReply` (module level) calls `readSignInReply(window.location.hash, Date.now())`. When it is `'signed-in'` it calls `saveSignIn(window.localStorage, EDITION.prefix, token, expiresAt)` and sets `EDITION.prefix + STORAGE_ITEM` to `'drive'`. For any reply it then calls `window.history.replaceState(null, '', window.location.pathname + window.location.search + reply.state)`, so the address goes back to the page the user was on and the token never stays in the address. It returns the reply, or null.
- **sign-in-failed**: after a `'failed'` reply the notice starts as `DRIVE_SIGN_IN_FAILED`, and the storage choice is unchanged.
- **drive-store**: `driveFor()` is `clearNameStore(namedStore(driveStore(fetchFn, driveToken), DRIVE_PREFIX), sharingDrive(fetchFn, driveToken), DRIVE_PREFIX)`, where `DRIVE_PREFIX` is `'test-'` in the test version and `''` otherwise, so the test version keeps its own files in Drive apart from the main version's, and each app's file has a clear name such as `test-a@b.com-trip-planner.json` (see `src/shared/sharing.ts`).
- **menu-sharing**: while the store is Drive, `MenuApp` gets `sharing={menuSharing}`, a `sharingApi` for `menu.json` (app `menu`, name `Menu planner`), made with `useMemo` on the store only. Its `pick` loads Google's picker with `loadPicker(browserPickerPage(window))` and calls `pickFile` with the saved token and the build's `VITE_PICKER_KEY`; its `saveOwn` saves the loaded meals once with `saveData(store, await loadData(store))`. Otherwise `sharing` is null (#282 (Apps: share an app with another person through Google Drive, merged automatically)).
- **drive-first-move**: the Drive store's `read(name)` falls back to this browser's copy when Drive has no such file: when the Drive read gives `null`, it reads `browserStore(window.localStorage, EDITION.prefix).read(name)`, and if that is not `null` it writes that text to Drive under the same name before returning it. So the first sign-in copies what was kept in this browser into Drive. When Drive has the file, Drive's copy is used and the browser copy is left alone. `getToken` gives `savedToken(window.localStorage, EDITION.prefix, Date.now())` when it is not `''`; otherwise it shows the reconnect notice and rejects with `new Error(DRIVE_RECONNECT)`.
- **folder-kept**: the folder choice survives a reload (#291 (Apps: the chosen folder is forgotten when the page reloads)). `FOLDER_DB` (module level, not exported) is `EDITION.prefix + 'folder'`.
  When a folder is picked, `onUseFolder` saves the handle with `saveFolder(window.indexedDB, FOLDER_DB, handle as SavedFolderHandle)` (a failure is ignored) and sets `EDITION.prefix + STORAGE_ITEM` to `'folder'`.
  When that item is `'folder'` at the start and `canPickFolder(window)` is true, the store starts as `savedFolderStore(window.indexedDB, FOLDER_DB, () => setFolderAsk(true))`.
  While `folderAsk` is true the page shows, straight after the reconnect notice, `<div role="alert" className="notice">` with `<p>` reading `FOLDER_REOPEN` and `<button type="button">Open the folder</button>`:
  it calls `reopenFolder(window.indexedDB, FOLDER_DB)`; a store sets `folderAsk` false and becomes the store; null calls `onUseFolder()` so the person can choose it again. `onUseBrowser` and a picked folder set `folderAsk` false.
- **reconnect**: while the reconnect notice is on (from the start when Drive is the chosen storage and `savedToken(...)` is `''`, or once `getToken` finds no token), the page shows `<div role="alert" className="notice">` with `<p>` reading `DRIVE_RECONNECT` and `<button type="button">Reconnect Google Drive</button>` that calls `onUseDrive`.
- **notice**: any other notice shows in a `<div role="status" className="notice">` holding a `<p>` with the text and a `<button type="button">Dismiss</button>` that clears it and then moves the keyboard to the page's `main` with `document.getElementById('main')?.focus()`, so it is not lost when the button goes.
- **update**: `updateWaiting` starts as `updateReady()`, and an effect run once sets it true through `onUpdateReady` (returning its stop function). While it is true, straight after the reconnect notice, the page shows `<div role="status" className="notice">` with `<p>` reading `UPDATE_READY` and `<button type="button">Reload</button>` that calls `reloadToUpdate`.
- **test-banner**: in the test version, every page starts with `<p className="edition-banner">` reading `Test version. What you save here is kept apart from the main version.`, placed before the page in a fragment, exactly as in the Shape; the main version shows nothing extra.
- **version**: after the page, last in the fragment, every page shows `<p className="app-version">` with `appVersion(versionParts(currentVersions(RELEASES, EDITION.test), route.app))` (the app's own version and the platform's, #278 (Apps: proper version numbers, major.minor per app and for the shared platform)), then ` · ` and a link `What changed` (`href` `'#/changes'`), then ` · ` and a link `Install` (`href` `'#/install'`), so the user can see which version is running and when it was deployed (#265 (Show the version number and deploy date in the apps)).
- **test-edition**: in the test version, `GEMINI_KEY` is `'apps-test:gemini-key'`, every `browserStore` uses `EDITION.prefix`, and the title starts with `Test version - `, so nothing it saves touches the main version's data.
- **imports**: the file's imports are exactly these lines, and no others; never declare your own shape for Google or for a folder, use `GoogleLike` and `FolderHandleLike` as imported:
  `import { useState, useEffect, useMemo, useSyncExternalStore } from 'react'`,
  `import type { JSX } from 'react'`,
  `import { EDITION } from './shared/edition.ts'`,
  `import { parseHash } from './shared/router.ts'`,
  `import { browserStore, type TextStore } from './shared/storage.ts'`,
  `import { folderStore, canPickFolder } from './shared/folderStore.ts'` (exactly these two names: `FolderHandleLike` is not imported, because the picker is typed with `SavedFolderHandle`),
  `import { FOLDER_REOPEN, reopenFolder, saveFolder, savedFolderStore, type SavedFolderHandle } from './shared/savedFolder.ts'` (copy this line word for word: `FOLDER_REOPEN` is used in the folder notice and must be imported here, never left out or declared again),
  `import { driveStore, type FetchLike } from './shared/driveStore.ts'`,
  `import { DRIVE_SCOPE } from './shared/googleAuth.ts'`,
  `import { APPDATA_SCOPE, settingsStore } from './shared/userSettings.ts'`,
  `import { appVersion } from './shared/version.ts'`,
  `import { namedStore, readSignInReply, saveSignIn, savedToken, signInUrl, STORAGE_ITEM, type SignInReply } from './shared/driveSignIn.ts'`,
  `import { PlannerApp } from './planner/PlannerApp.tsx'`,
  `import { TripApp } from './trip/TripApp.tsx'`,
  `import { MenuApp } from './menu/MenuApp.tsx'`,
  `import { ExerciseApp } from './exercise/ExerciseApp.tsx'`,
  `import { Launcher } from './home/Launcher.tsx'`,
  `import { PrivacyPage } from './home/PrivacyPage.tsx'`, `import { ChangeLogPage } from './home/ChangeLogPage.tsx'`,
  `import { RELEASES, currentVersions, versionParts } from './shared/changelog.ts'`,
  `import { setInstallLinks } from './shared/install.ts'`,
  `import { onUpdateReady, reloadToUpdate, updateReady, UPDATE_READY } from './shared/pwaUpdate.ts'`,
  `import { InstallPage } from './home/InstallPage.tsx'`.
  The one window shape is exactly `interface PickerWindow { showDirectoryPicker(options: { mode: 'readwrite' }): Promise<FolderHandleLike> }`.
- **gemini-key**: the key starts as `window.localStorage.getItem(GEMINI_KEY) ?? devGeminiKey()`. `onGeminiKey(key)` stores it under `GEMINI_KEY`, or removes that item when `key` is `''`, and updates the state.
- **drive-key**: while Drive is the chosen storage and a sign-in is saved, the key also lives in the user's hidden Drive app data, in `SETTINGS_FILE` (exported: `'test-settings.json'` in the test version, `'settings.json'` in the main one), through `settingsStore(fetchFn, getToken, SETTINGS_FILE)` from `driveSettings()` in the Shape. `onGeminiKey` then also saves `{ geminiApiKey: key }`, or `{ geminiApiKey: null }` for `''` so Remove key clears both copies. When `App` starts, it reads the settings once: a key in Drive with none in this browser is stored under `GEMINI_KEY` and shown; a key in this browser with none in Drive is saved to Drive. A failed settings call changes nothing and shows nothing. The developer key from `devGeminiKey()` is never saved to Drive.
- **dev-key**: `devGeminiKey()` (module level, exported) returns `import.meta.env.VITE_GEMINI_TEST_KEY` when `import.meta.env.DEV` is true and that value is a non-empty string, otherwise `''`. It lets a developer's own key in the git-ignored `.env.local` fill in the key on the local dev server only. It is never written to `localStorage`, and in a production build (`DEV` false) it is always `''`.
- **props**: `PlannerApp` also gets `appUrl` `window.location.origin + window.location.pathname`, `go` that sets `window.location.hash`, and `fetchFn`, the module-level function in the Shape.

## Shape
The whole file, exactly:
```tsx
import { useState, useEffect, useMemo, useSyncExternalStore } from 'react'
import type { JSX } from 'react'
import { EDITION } from './shared/edition.ts'
import { parseHash } from './shared/router.ts'
import { browserStore, type TextStore } from './shared/storage.ts'
import { folderStore, canPickFolder, type FolderHandleLike } from './shared/folderStore.ts'
import { driveStore, type FetchLike } from './shared/driveStore.ts'
import { DRIVE_SCOPE } from './shared/googleAuth.ts'
import { APPDATA_SCOPE, settingsStore } from './shared/userSettings.ts'
import { appVersion } from './shared/version.ts'
import { namedStore, readSignInReply, saveSignIn, savedToken, signInUrl, STORAGE_ITEM, type SignInReply } from './shared/driveSignIn.ts'
import { PlannerApp } from './planner/PlannerApp.tsx'
import { TripApp } from './trip/TripApp.tsx'
import { MenuApp } from './menu/MenuApp.tsx'
import { ExerciseApp } from './exercise/ExerciseApp.tsx'
import { Launcher } from './home/Launcher.tsx'
import { PrivacyPage } from './home/PrivacyPage.tsx'
import { ChangeLogPage } from './home/ChangeLogPage.tsx'
import { RELEASES, currentVersions, versionParts } from './shared/changelog.ts'
import { setInstallLinks } from './shared/install.ts'
import { onUpdateReady, reloadToUpdate, updateReady, UPDATE_READY } from './shared/pwaUpdate.ts'
import { InstallPage } from './home/InstallPage.tsx'
import { clearNameStore, sharingApi, sharingDrive, type SharingApi } from './shared/sharing.ts'
import { browserPickerPage, loadPicker, pickFile } from './shared/picker.ts'
import { loadData, saveData } from './menu/persist.ts'

/** The developer's own key from `.env.local`, on the local dev server only. */
export function devGeminiKey(): string {
  if (!import.meta.env.DEV) return ''
  const key: unknown = import.meta.env.VITE_GEMINI_TEST_KEY
  return typeof key === 'string' ? key.trim() : ''
}

function takeSignInReply(): SignInReply | null {
  const reply = readSignInReply(window.location.hash, Date.now())
  if (reply === null) return null
  if (reply.kind === 'signed-in') {
    saveSignIn(window.localStorage, EDITION.prefix, reply.token, reply.expiresAt)
    window.localStorage.setItem(EDITION.prefix + STORAGE_ITEM, 'drive')
  }
  window.history.replaceState(null, '', window.location.pathname + window.location.search + reply.state)
  return reply
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}
function readHash(): string {
  return window.location.hash
}

/** 'apps:gemini-key' in the main version, 'apps-test:gemini-key' in the test version. */
export const GEMINI_KEY = EDITION.prefix + 'gemini-key'
/** The user's private settings file in their hidden Drive app data folder; the test version keeps its own. */
export const SETTINGS_FILE = EDITION.test ? 'test-settings.json' : 'settings.json'
/** What the Google sign-in asks for: the app's own Drive files, and the hidden app data folder for settings. */
export const SIGN_IN_SCOPE = DRIVE_SCOPE + ' ' + APPDATA_SCOPE
/** The Google sign-in client for Google Drive (the Google Cloud project "Apps"). Public by design, not a secret. */
export const GOOGLE_CLIENT_ID = '840422606157-jgehf3berpq98g851bgmlinvfja8jieh.apps.googleusercontent.com'
const FOLDER_DB = EDITION.prefix + 'folder'
export const DRIVE_RECONNECT = 'Your Google Drive sign-in has run out. Sign in again to keep saving there.'
export const DRIVE_SIGN_IN_FAILED = 'Google Drive sign-in did not finish, so your data stays where it was.'
/** Leaving the page for Google's sign-in. An object, so tests can replace `to`. */
export const nav: { to(url: string): void } = { to: (url) => window.location.assign(url) }

const fetchFn: FetchLike = (url, init) => window.fetch(url, init)
/** The browser key for Google's file picker, set at build time; restricted by Google to the Picker and the apps' own sites. */
const PICKER_KEY: unknown = import.meta.env.VITE_PICKER_KEY
const DRIVE_PREFIX = EDITION.test ? 'test-' : ''

/** The settings file in Drive while a sign-in is saved; null otherwise. It never shows the reconnect notice. */
function driveSettings() {
  if (window.localStorage.getItem(EDITION.prefix + STORAGE_ITEM) !== 'drive') return null
  const token = savedToken(window.localStorage, EDITION.prefix, Date.now())
  if (token === '') return null
  return settingsStore(fetchFn, () => Promise.resolve(token), SETTINGS_FILE)
}

export function App(): JSX.Element {
  const [reply] = useState(takeSignInReply)
  // The snapshot must be the hash string: a new route object on every read loops forever.
  const hash = useSyncExternalStore(subscribe, readHash)
  const route = useMemo(() => parseHash(hash), [hash])
  const driveChosen = () => window.localStorage.getItem(EDITION.prefix + STORAGE_ITEM) === 'drive'
  const [reconnect, setReconnect] = useState(() => driveChosen() && savedToken(window.localStorage, EDITION.prefix, Date.now()) === '')
  const driveToken = (): Promise<string> => {
    const token = savedToken(window.localStorage, EDITION.prefix, Date.now())
    if (token !== '') return Promise.resolve(token)
    setReconnect(true)
    return Promise.reject(new Error(DRIVE_RECONNECT))
  }
  const driveFor = (): TextStore => {
    const drive = clearNameStore(namedStore(driveStore(fetchFn, driveToken), DRIVE_PREFIX), sharingDrive(fetchFn, driveToken), DRIVE_PREFIX)
    const local = browserStore(window.localStorage, EDITION.prefix)
    return {
      ...drive,
      async read(name) {
        const text = await drive.read(name)
        if (text !== null) return text
        const kept = await local.read(name)
        if (kept !== null) await drive.write(name, kept)
        return kept
      },
    }
  }
  const [folderAsk, setFolderAsk] = useState(false)
  const folderChosen = () => window.localStorage.getItem(EDITION.prefix + STORAGE_ITEM) === 'folder' && canPickFolder(window)
  const [store, setStore] = useState<TextStore>(() => (driveChosen() ? driveFor() : folderChosen() ? savedFolderStore(window.indexedDB, FOLDER_DB, () => setFolderAsk(true)) : browserStore(window.localStorage, EDITION.prefix)))
  // Sharing the Menu planner through Drive (#282); null unless the meals are saved in Drive. Made again only when the store changes.
  const menuSharing = useMemo<SharingApi | null>(() => {
    if (store.kind !== 'drive') return null
    return sharingApi({
      drive: sharingDrive(fetchFn, driveToken),
      store: namedStore(driveStore(fetchFn, driveToken), DRIVE_PREFIX),
      file: 'menu.json',
      prefix: DRIVE_PREFIX,
      app: 'menu',
      appName: 'Menu planner',
      base: window.location.origin + window.location.pathname,
      pick: async (fileId, email) => pickFile(await loadPicker(browserPickerPage(window)), { fileId, email, token: await driveToken(), apiKey: typeof PICKER_KEY === 'string' ? PICKER_KEY : '' }),
      saveOwn: async () => { await saveData(store, await loadData(store)) },
    })
    // driveToken only reads the saved sign-in, so the store alone decides when this is made again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store])
  const [geminiKey, setGeminiKey] = useState(() => window.localStorage.getItem(GEMINI_KEY) ?? devGeminiKey())
  const [notice, setNotice] = useState(reply?.kind === 'failed' ? DRIVE_SIGN_IN_FAILED : '')
  const leaveDrive = () => { window.localStorage.removeItem(EDITION.prefix + STORAGE_ITEM); setReconnect(false) }

  // After a Drive sign-in, the key follows the user: Drive's copy fills an empty browser, and a browser's key fills an empty Drive.
  useEffect(() => {
    const settings = driveSettings()
    if (settings === null) return
    settings.get().then((saved) => {
      const inDrive = typeof saved.geminiApiKey === 'string' ? saved.geminiApiKey : ''
      const here = window.localStorage.getItem(GEMINI_KEY) ?? ''
      if (inDrive !== '' && here === '') {
        window.localStorage.setItem(GEMINI_KEY, inDrive)
        setGeminiKey(inDrive)
      } else if (inDrive === '' && here !== '') {
        return settings.save({ geminiApiKey: here }, new Date())
      }
    }).catch(() => undefined)
  }, [])

  useEffect(() => {
    const name = route.app === 'planner' ? 'Planner' : route.app === 'trip' ? 'Trip planner' : route.app === 'menu' ? 'Menu planner' : route.app === 'exercise' ? 'Exercise planner' : route.app === 'privacy' ? 'Privacy' : route.app === 'changes' ? 'What changed' : route.app === 'install' ? 'Install as an app' : 'Apps'
    document.title = EDITION.test ? EDITION.label + ' - ' + name : name
    setInstallLinks(document, route.app, EDITION.test)
  }, [route.app])

  const [updateWaiting, setUpdateWaiting] = useState(updateReady)
  useEffect(() => onUpdateReady(() => setUpdateWaiting(true)), [])

  const onUseBrowser = () => { setNotice(''); leaveDrive(); setFolderAsk(false); setStore(browserStore(window.localStorage, EDITION.prefix)) }
  // onUseFolder: copy it exactly, with the picker typed as returning Promise<SavedFolderHandle>, so `handle` is typed.
  const onUseFolder = () => {
    ;(window as unknown as { showDirectoryPicker(options: { mode: 'readwrite' }): Promise<SavedFolderHandle> }).showDirectoryPicker({ mode: 'readwrite' }).then(
      (handle) => {
        setNotice(''); leaveDrive(); setFolderAsk(false)
        window.localStorage.setItem(EDITION.prefix + STORAGE_ITEM, 'folder')
        saveFolder(window.indexedDB, FOLDER_DB, handle as SavedFolderHandle).catch(() => undefined)
        setStore(folderStore(handle))
      },
      () => undefined,
    )
  }
  const onOpenFolder = () => {
    reopenFolder(window.indexedDB, FOLDER_DB).then((reopened) => {
      if (reopened === null) { onUseFolder(); return }
      setFolderAsk(false)
      setStore(reopened)
    }, () => onUseFolder())
  }
  const onUseDrive = () => {
    setNotice('')
    const state = window.location.hash === '' ? '#/' : window.location.hash
    nav.to(signInUrl(GOOGLE_CLIENT_ID, window.location.origin + window.location.pathname, SIGN_IN_SCOPE, state))
  }
  const onGeminiKey = (key: string) => {
    if (key === '') {
      window.localStorage.removeItem(GEMINI_KEY)
    } else {
      window.localStorage.setItem(GEMINI_KEY, key)
    }
    setGeminiKey(key)
    driveSettings()?.save({ geminiApiKey: key === '' ? null : key }, new Date()).catch(() => undefined)
  }
  const go = (hash: string) => { window.location.hash = hash }

  let page: JSX.Element
  if (route.app === 'planner') page = <PlannerApp store={store} route={route} appUrl={window.location.origin + window.location.pathname} canUseFolder={canPickFolder(window)} onUseBrowser={onUseBrowser} onUseFolder={onUseFolder} onUseDrive={onUseDrive} geminiKey={geminiKey} onGeminiKey={onGeminiKey} go={go} fetchFn={fetchFn} />
  else if (route.app === 'trip') page = <TripApp store={store} route={route} canUseFolder={canPickFolder(window)} onUseBrowser={onUseBrowser} onUseFolder={onUseFolder} onUseDrive={onUseDrive} geminiKey={geminiKey} onGeminiKey={onGeminiKey} go={go} fetchFn={fetchFn} />
  else if (route.app === 'menu') page = <MenuApp store={store} route={route} canUseFolder={canPickFolder(window)} onUseBrowser={onUseBrowser} onUseFolder={onUseFolder} onUseDrive={onUseDrive} geminiKey={geminiKey} onGeminiKey={onGeminiKey} go={go} fetchFn={fetchFn} sharing={menuSharing} />
  else if (route.app === 'exercise') page = <ExerciseApp store={store} route={route} canUseFolder={canPickFolder(window)} onUseBrowser={onUseBrowser} onUseFolder={onUseFolder} onUseDrive={onUseDrive} geminiKey={geminiKey} onGeminiKey={onGeminiKey} go={go} fetchFn={fetchFn} />
  else if (route.app === 'privacy') page = <PrivacyPage />
  else if (route.app === 'changes') page = <ChangeLogPage test={EDITION.test} releases={RELEASES} />
  else if (route.app === 'install') page = <InstallPage />
  else page = <Launcher />

  return (
    <>
      {EDITION.test && <p className="edition-banner">Test version. What you save here is kept apart from the main version.</p>}
      {reconnect && (
        <div role="alert" className="notice">
          <p>{DRIVE_RECONNECT}</p>
          <button type="button" onClick={onUseDrive}>Reconnect Google Drive</button>
        </div>
      )}
      {folderAsk && (
        <div role="alert" className="notice">
          <p>{FOLDER_REOPEN}</p>
          <button type="button" onClick={onOpenFolder}>Open the folder</button>
        </div>
      )}
      {updateWaiting && (
        <div role="status" className="notice">
          <p>{UPDATE_READY}</p>
          <button type="button" onClick={reloadToUpdate}>Reload</button>
        </div>
      )}
      {notice !== '' && (
        <div role="status" className="notice">
          <p>{notice}</p>
          <button type="button" onClick={() => { setNotice(''); document.getElementById('main')?.focus() }}>Dismiss</button>
        </div>
      )}
      {page}
      <p className="app-version">{appVersion(versionParts(currentVersions(RELEASES, EDITION.test), route.app))} · <a href="#/changes">What changed</a> · <a href="#/install">Install</a></p>
    </>
  )
}
```

## Out of scope
Other apps, service worker registration (the build adds it).
