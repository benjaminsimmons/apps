# App.tsx

**File:** `src/App.tsx`
**Tests:** `tests/App.test.tsx`
**Depends on:** `src/shared/edition.ts`, `src/shared/router.ts`, `src/shared/folderStore.ts`, `src/shared/version.ts`, `src/shared/changelog.ts`, `src/shared/install.ts`, `src/planner/PlannerApp.tsx`, `src/trip/TripApp.tsx`, `src/menu/MenuApp.tsx`, `src/exercise/ExerciseApp.tsx`, `src/home/Launcher.tsx`, `src/home/PrivacyPage.tsx`, `src/home/ChangeLogPage.tsx`, `src/home/InstallPage.tsx`, `src/home/AiUsagePage.tsx`, `src/AppNotices.tsx`, `src/appConfig.ts`, `src/useAppStore.ts`, `src/useGeminiKey.ts`, `src/shared/attachContext.ts`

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
- **ai-usage**: `#/ai-usage` shows `<AiUsagePage store={browserStore} logKey={AI_LOG_KEY} />` with the tab title `AI usage`, and the version line at the foot of every page ends ` · <a href="#/ai-usage">AI usage</a>` after Install.
- **route**: the address is read with `useSyncExternalStore`, using a module-level `subscribe` function that listens for `hashchange` on `window`, and `() => window.location.hash`; the route is `parseHash(hash)`.
- **pages**: route app `planner` shows `PlannerApp`; `trip` shows `TripApp`; `menu` shows `MenuApp`; `exercise` shows `ExerciseApp`; `privacy` shows `PrivacyPage`; `install` shows `<InstallPage />`; `changes` shows `<ChangeLogPage test={EDITION.test} releases={RELEASES} />` (#272 (Apps: a change log page, filtered by app or showing all)); anything else shows `Launcher`.
- **trip-props**: `TripApp` gets the same `store`, `route`, `canUseFolder`, `onUseBrowser`, `onUseFolder`, `onUseDrive`, `geminiKey`, `onGeminiKey`, `go` and `fetchFn` as `PlannerApp`. Each app keeps its own file in the chosen storage (`planner.json`, `trip.json`), so they share the storage choice and the Gemini key but never each other's data.
- **menu-props**: `MenuApp` gets the same `store`, `route`, `canUseFolder`, `onUseBrowser`, `onUseFolder`, `onUseDrive`, `geminiKey`, `onGeminiKey`, `go` and `fetchFn` as `TripApp`, and nothing else (it makes its own listener). It keeps its own file, `menu.json`, in the chosen storage, so it shares the storage choice and the Gemini key with the other apps but never their data.
- **exercise-props**: `ExerciseApp` gets the same `store`, `route`, `canUseFolder`, `onUseBrowser`, `onUseFolder`, `onUseDrive`, `geminiKey`, `onGeminiKey`, `go` and `fetchFn` as `MenuApp`, and nothing else. It keeps its own file, `exercise.json`, in the chosen storage, so it shares the storage choice and the Gemini key with the other apps but never their data.
- **title**: an effect sets `document.title` to `Planner` for the Planner, `Trip planner` for the Trip planner, `Menu planner` for the Menu planner, `Exercise planner` for the Exercise planner, `Privacy` for the privacy page, `What changed` for the change log, `Install as an app` for the install page, and `Apps` otherwise. The same effect calls `setInstallLinks(document, route.app, EDITION.test)`, so installing from an app gives that app's own icon and name (#277 (Apps: polish installing as an app (names, install help, each app installable on its own))). In the test version (`EDITION.test`) the title starts with `EDITION.label + ' - '`, for example `Test version - Planner`.
- **drive-shown**: `PlannerApp`, `TripApp`, `MenuApp` and `ExerciseApp` get `onUseDrive`, so each Settings page shows `Use Google Drive`.
- **version**: after the page, last in the fragment, every page shows `<p className="app-version">` with `appVersion(versionParts(currentVersions(RELEASES, EDITION.test), route.app))` (the app's own version and the platform's, #278 (Apps: proper version numbers, major.minor per app and for the shared platform)), then ` · ` and a link `What changed` (`href` `'#/changes'`), then ` · ` and a link `Install` (`href` `'#/install'`), so the user can see which version is running and when it was deployed (#265 (Show the version number and deploy date in the apps)).
- **test-edition**: in the test version, `GEMINI_KEY` is `'apps-test:gemini-key'`, every `browserStore` uses `EDITION.prefix`, and the title starts with `Test version - `, so nothing it saves touches the main version's data.
- **props**: `PlannerApp` also gets `appUrl` `window.location.origin + window.location.pathname`, `go` that sets `window.location.hash`, and `fetchFn` from `appConfig.ts`.
- **store-and-key**: where the apps save comes from `useAppStore(reply?.kind === 'failed')`, and the Gemini key from `useGeminiKey()`. The props every app takes are in one object, `shared`.
- **exports**: the constants from `appConfig.ts` that the tests read are exported again from this file.
- **attachments**: the page sits in `<AttachmentStoreContext.Provider value={storage.attachments}>` (from `src/shared/attachContext.ts`), so attachment fields know where files go.

## Out of scope
Other apps, service worker registration (the build adds it).

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { InstallPage } from './home/InstallPage.tsx'
import { AppNotices } from './AppNotices.tsx'
import { fetchFn, takeSignInReply } from './appConfig.ts'
=======
import { InstallPage } from './home/InstallPage.tsx'
import { AiUsagePage } from './home/AiUsagePage.tsx'
import { AppNotices } from './AppNotices.tsx'
import { AI_LOG_KEY, browserStore, fetchFn, takeSignInReply } from './appConfig.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
    const name = route.app === 'planner' ? 'Planner' : route.app === 'trip' ? 'Trip planner' : route.app === 'menu' ? 'Menu planner' : route.app === 'exercise' ? 'Exercise planner' : route.app === 'privacy' ? 'Privacy' : route.app === 'changes' ? 'What changed' : route.app === 'install' ? 'Install as an app' : 'Apps'
=======
    const name = route.app === 'planner' ? 'Planner' : route.app === 'trip' ? 'Trip planner' : route.app === 'menu' ? 'Menu planner' : route.app === 'exercise' ? 'Exercise planner' : route.app === 'privacy' ? 'Privacy' : route.app === 'changes' ? 'What changed' : route.app === 'install' ? 'Install as an app' : route.app === 'ai-usage' ? 'AI usage' : 'Apps'
>>>>>>> REPLACE
<<<<<<< SEARCH
  else if (route.app === 'install') page = <InstallPage />
  else page = <Launcher />
=======
  else if (route.app === 'install') page = <InstallPage />
  else if (route.app === 'ai-usage') page = <AiUsagePage store={browserStore} logKey={AI_LOG_KEY} />
  else page = <Launcher />
>>>>>>> REPLACE
<<<<<<< SEARCH
      <p className="app-version">{appVersion(versionParts(currentVersions(RELEASES, EDITION.test), route.app))} · <a href="#/changes">What changed</a> · <a href="#/install">Install</a></p>
=======
      <p className="app-version">{appVersion(versionParts(currentVersions(RELEASES, EDITION.test), route.app))} · <a href="#/changes">What changed</a> · <a href="#/install">Install</a> · <a href="#/ai-usage">AI usage</a></p>
>>>>>>> REPLACE
```
