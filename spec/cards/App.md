# App.tsx

**File:** `src/App.tsx`
**Tests:** `tests/App.test.tsx`, `tests/App-oneDrive.test.tsx`
**Depends on:** `src/shared/edition.ts`, `src/shared/router.ts`, `src/shared/folderStore.ts`, `src/shared/version.ts`, `src/shared/changelog.ts`, `src/shared/install.ts`, `src/planner/PlannerApp.tsx`, `src/trip/TripApp.tsx`, `src/menu/MenuApp.tsx`, `src/exercise/ExerciseApp.tsx`, `src/home/Launcher.tsx`, `src/home/PrivacyPage.tsx`, `src/home/ChangeLogPage.tsx`, `src/home/InstallPage.tsx`, `src/home/AiUsagePage.tsx`, `src/AppNotices.tsx`, `src/appConfig.ts`, `src/useAppStore.ts`, `src/useGeminiKey.ts`, `src/shared/attachContext.ts`, `src/shared/oneDriveChoice.ts`

## Purpose
The shell for every app: reads the web address after `#`, shows the home page, an app, or the privacy page,
and holds the choices shared by all apps: where data is saved and the optional Gemini key.

## Interface
```ts
import type { JSX } from 'react'

export { devGeminiKey, DRIVE_RECONNECT, DRIVE_SIGN_IN_FAILED, GEMINI_KEY, GOOGLE_CLIENT_ID, nav, SETTINGS_FILE, SIGN_IN_SCOPE } from './appConfig.ts'

export function App(): JSX.Element
```

## Rules
- **route**: the address is read with `useSyncExternalStore`, using a module-level `subscribe` function that listens for `hashchange` on `window`, and a module-level `readHash` giving `window.location.hash` (the snapshot must be the hash string); the route is `useMemo(() => parseHash(hash), [hash])`. `subscribe` also keeps each listener in a module-level `readers` set (removed again by its clean-up), for `go`.
- **sign-in-reply**: the first hook is `const [reply] = useState(takeSignInReply)`, before the address is read.
- **store-and-key**: where the apps save comes from `useAppStore(reply?.kind === 'failed', reply?.service ?? 'drive')`, so a failed OneDrive sign-in says OneDrive, and the Gemini key from `useGeminiKey()`. The props every app takes are in one object, `shared`: `{ store: storage.store, route, canUseFolder: canPickFolder(window), onUseBrowser: storage.onUseBrowser, onUseFolder: storage.onUseFolder, onUseDrive: storage.onUseDrive, geminiKey, onGeminiKey, go, fetchFn }`.
- **pages**: route app `planner` shows `<PlannerApp appUrl={window.location.origin + window.location.pathname} {...shared} />`; `trip` shows `<TripApp {...shared} />`; `menu` shows `<MenuApp {...shared} sharing={storage.menuSharing} />`; `exercise` shows `<ExerciseApp {...shared} />`; `privacy` shows `<PrivacyPage />`; `changes` shows `<ChangeLogPage test={EDITION.test} releases={RELEASES} />`; `install` shows `<InstallPage />`; `ai-usage` shows `<AiUsagePage store={browserStore} logKey={AI_LOG_KEY} />`; anything else shows `<Launcher />`. Each app keeps its own file in the chosen storage (`planner.json`, `trip.json`, `menu.json`, `exercise.json`), so they share the storage choice and the Gemini key but never each other's data.
- **go**: `go(hash)` sets `window.location.hash` and then calls every listener in `readers` at once, so the page changes within the click that called it, not on the browser's later `hashchange` (a key pressed straight after opening a task, such as Escape, then reaches its details).
- **title**: an effect on `route.app` sets `document.title` to `Planner`, `Trip planner`, `Menu planner`, `Exercise planner`, `Privacy`, `What changed`, `Install as an app` or `AI usage` for those pages, and `Apps` otherwise; in the test version (`EDITION.test`) the title starts with `EDITION.label + ' - '`, for example `Test version - Planner`. The same effect calls `setInstallLinks(document, route.app, EDITION.test)`.
- **notices**: first in the fragment, `<AppNotices reconnect={storage.reconnect} oneDriveReconnect={storage.oneDriveReconnect} folderAsk={storage.folderAsk} notice={storage.notice} onUseDrive={storage.onUseDrive} onUseOneDrive={storage.onUseOneDrive} onOpenFolder={storage.onOpenFolder} onDismiss={storage.clearNotice} />`.
- **providers**: the page sits in `<AttachmentStoreContext.Provider value={storage.attachments}>` (attachment fields know where files go), and inside that in `<OneDriveChoiceContext.Provider value={storage.onUseOneDrive}>`, so every Settings page offers Use OneDrive once it is set up, without passing it through each app.
- **version**: after the page, last in the fragment, every page shows `<p className="app-version">` with `appVersion(versionParts(currentVersions(RELEASES, EDITION.test), route.app))`, then ` · ` and a link `What changed` (`href` `'#/changes'`), then ` · ` and a link `Install` (`href` `'#/install'`), then ` · ` and a link `AI usage` (`href` `'#/ai-usage'`).
- **test-edition**: in the test version, `GEMINI_KEY` is `'apps-test:gemini-key'`, every `browserStore` uses `EDITION.prefix`, and the title starts with `Test version - `, so nothing it saves touches the main version's data.
- **exports**: the constants from `appConfig.ts` that the tests read are exported again from this file, exactly as in the Interface.

## Shape
```tsx
  return (
    <>
      <AppNotices reconnect={storage.reconnect} oneDriveReconnect={storage.oneDriveReconnect} folderAsk={storage.folderAsk} notice={storage.notice}
        onUseDrive={storage.onUseDrive} onUseOneDrive={storage.onUseOneDrive} onOpenFolder={storage.onOpenFolder} onDismiss={storage.clearNotice} />
      <AttachmentStoreContext.Provider value={storage.attachments}>
        <OneDriveChoiceContext.Provider value={storage.onUseOneDrive}>{page}</OneDriveChoiceContext.Provider>
      </AttachmentStoreContext.Provider>
      <p className="app-version">{appVersion(versionParts(currentVersions(RELEASES, EDITION.test), route.app))} · <a href="#/changes">What changed</a> · <a href="#/install">Install</a> · <a href="#/ai-usage">AI usage</a></p>
    </>
  )
```

## Out of scope
Other apps, service worker registration (the build adds it).

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { AttachmentStoreContext } from './shared/attachContext.ts'

=======
import { AttachmentStoreContext } from './shared/attachContext.ts'
import { OneDriveChoiceContext } from './shared/oneDriveChoice.ts'

>>>>>>> REPLACE
<<<<<<< SEARCH
  const storage = useAppStore(reply?.kind === 'failed')
=======
  const storage = useAppStore(reply?.kind === 'failed', reply?.service ?? 'drive')
>>>>>>> REPLACE
<<<<<<< SEARCH
      <AppNotices reconnect={storage.reconnect} folderAsk={storage.folderAsk} notice={storage.notice}
        onUseDrive={storage.onUseDrive} onOpenFolder={storage.onOpenFolder} onDismiss={storage.clearNotice} />
      <AttachmentStoreContext.Provider value={storage.attachments}>{page}</AttachmentStoreContext.Provider>
=======
      <AppNotices reconnect={storage.reconnect} oneDriveReconnect={storage.oneDriveReconnect} folderAsk={storage.folderAsk} notice={storage.notice}
        onUseDrive={storage.onUseDrive} onUseOneDrive={storage.onUseOneDrive} onOpenFolder={storage.onOpenFolder} onDismiss={storage.clearNotice} />
      <AttachmentStoreContext.Provider value={storage.attachments}>
        <OneDriveChoiceContext.Provider value={storage.onUseOneDrive}>{page}</OneDriveChoiceContext.Provider>
      </AttachmentStoreContext.Provider>
>>>>>>> REPLACE
```
