# appConfig.ts

**File:** `src/appConfig.ts`
**Tests:** `tests/appConfig.test.ts`
**Depends on:** `src/shared/edition.ts`, `src/shared/driveStore.ts`, `src/shared/googleAuth.ts`, `src/shared/userSettings.ts`, `src/shared/driveSignIn.ts`, `src/shared/aiLog.ts`, `src/shared/router.ts`

## Purpose
The names, addresses and small start-up steps that `App.tsx` and its hooks share.

## Interface
```ts
export function devGeminiKey(): string
export function takeSignInReply(): SignInReply | null
export const GEMINI_KEY = EDITION.prefix + 'gemini-key'
export const SETTINGS_FILE = EDITION.test ? 'test-settings.json' : 'settings.json'
export const SIGN_IN_SCOPE = DRIVE_SCOPE + ' ' + APPDATA_SCOPE
export const GOOGLE_CLIENT_ID = '840422606157-jgehf3berpq98g851bgmlinvfja8jieh.apps.googleusercontent.com'
export const FOLDER_DB = EDITION.prefix + 'folder'
export const DRIVE_RECONNECT = 'Your Google Drive sign-in has run out. Sign in again to keep saving there.'
export const DRIVE_SIGN_IN_FAILED = 'Google Drive sign-in did not finish, so your data stays where it was.'
export const nav: { to(url: string): void } = { to: (url) => window.location.assign(url) }
export const fetchFn: FetchLike = (url, init) => window.fetch(url, init)
export const PICKER_KEY: unknown = import.meta.env.VITE_PICKER_KEY
export const DRIVE_PREFIX = EDITION.test ? 'test-' : ''
```

## Rules
- **ai-log**: `AI_LOG_KEY` is `EDITION.prefix + 'ai-log'`; `browserStore` reads and writes `window.localStorage` only when used; `fetchFn` is `loggingFetch` around `window.fetch`, with `browserStore`, `AI_LOG_KEY`, the time now and the app from `parseHash(window.location.hash).app`, so every Gemini call in every app is logged ("Apps: an AI usage log of what was sent to and received from Gemini, with token counts and cost estimates").
- **dev-key**: `devGeminiKey()` (module level, exported) returns `import.meta.env.VITE_GEMINI_TEST_KEY` when `import.meta.env.DEV` is true and that value is a non-empty string, otherwise `''`. It lets a developer's own key in the git-ignored `.env.local` fill in the key on the local dev server only. It is never written to `localStorage`, and in a production build (`DEV` false) it is always `''`.
- **sign-in-reply**: the first hook in `App` is `useState(takeSignInReply)`, before the address is read. `takeSignInReply` (module level) calls `readSignInReply(window.location.hash, Date.now())`. When it is `'signed-in'` it calls `saveSignIn(window.localStorage, EDITION.prefix, token, expiresAt)` and sets `EDITION.prefix + STORAGE_ITEM` to `'drive'`. For any reply it then calls `window.history.replaceState(null, '', window.location.pathname + window.location.search + reply.state)`, so the address goes back to the page the user was on and the token never stays in the address. It returns the reply, or null.

## Out of scope
Using them, which is in the files that import them.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { readSignInReply, saveSignIn, STORAGE_ITEM, type SignInReply } from './shared/driveSignIn.ts'

=======
import { readSignInReply, saveSignIn, STORAGE_ITEM, type SignInReply } from './shared/driveSignIn.ts'
import { loggingFetch, type LogStore } from './shared/aiLog.ts'
import { parseHash } from './shared/router.ts'

>>>>>>> REPLACE
<<<<<<< SEARCH
export const fetchFn: FetchLike = (url, init) => window.fetch(url, init)
=======
/** Where this browser keeps its AI usage log ("Apps: an AI usage log"); the test version keeps its own. */
export const AI_LOG_KEY = EDITION.prefix + 'ai-log'
/** This browser's localStorage, read only when used. */
export const browserStore: LogStore = {
  getItem: (key) => window.localStorage.getItem(key),
  setItem: (key, value) => { window.localStorage.setItem(key, value) },
  removeItem: (key) => { window.localStorage.removeItem(key) },
}
/** The apps' fetch: every call to Gemini is also logged in this browser, under the app that made it. */
export const fetchFn: FetchLike = loggingFetch((url, init) => window.fetch(url, init), browserStore, AI_LOG_KEY, () => new Date(), () => parseHash(window.location.hash).app)
>>>>>>> REPLACE
```
