# appConfig.ts

**File:** `src/appConfig.ts`
**Tests:** `tests/appConfig.test.ts`
**Depends on:** `src/shared/edition.ts`, `src/shared/driveStore.ts`, `src/shared/googleAuth.ts`, `src/shared/userSettings.ts`, `src/shared/driveSignIn.ts`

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
- **dev-key**: `devGeminiKey()` (module level, exported) returns `import.meta.env.VITE_GEMINI_TEST_KEY` when `import.meta.env.DEV` is true and that value is a non-empty string, otherwise `''`. It lets a developer's own key in the git-ignored `.env.local` fill in the key on the local dev server only. It is never written to `localStorage`, and in a production build (`DEV` false) it is always `''`.
- **sign-in-reply**: the first hook in `App` is `useState(takeSignInReply)`, before the address is read. `takeSignInReply` (module level) calls `readSignInReply(window.location.hash, Date.now())`. When it is `'signed-in'` it calls `saveSignIn(window.localStorage, EDITION.prefix, token, expiresAt)` and sets `EDITION.prefix + STORAGE_ITEM` to `'drive'`. For any reply it then calls `window.history.replaceState(null, '', window.location.pathname + window.location.search + reply.state)`, so the address goes back to the page the user was on and the token never stays in the address. It returns the reply, or null.

## Out of scope
Using them, which is in the files that import them.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { EDITION } from './shared/edition.ts'
import type { FetchLike } from './shared/driveStore.ts'
import { DRIVE_SCOPE } from './shared/googleAuth.ts'
import { APPDATA_SCOPE } from './shared/userSettings.ts'
import { readSignInReply, saveSignIn, STORAGE_ITEM, type SignInReply } from './shared/driveSignIn.ts'

/** The developer's own key from `.env.local`, on the local dev server only. */
export function devGeminiKey(): string {
  if (!import.meta.env.DEV) return ''
  const key: unknown = import.meta.env.VITE_GEMINI_TEST_KEY
  return typeof key === 'string' ? key.trim() : ''
}

export function takeSignInReply(): SignInReply | null {
  const reply = readSignInReply(window.location.hash, Date.now())
  if (reply === null) return null
  if (reply.kind === 'signed-in') {
    saveSignIn(window.localStorage, EDITION.prefix, reply.token, reply.expiresAt)
    window.localStorage.setItem(EDITION.prefix + STORAGE_ITEM, 'drive')
  }
  window.history.replaceState(null, '', window.location.pathname + window.location.search + reply.state)
  return reply
}

/** 'apps:gemini-key' in the main version, 'apps-test:gemini-key' in the test version. */
export const GEMINI_KEY = EDITION.prefix + 'gemini-key'
/** The user's private settings file in their hidden Drive app data folder; the test version keeps its own. */
export const SETTINGS_FILE = EDITION.test ? 'test-settings.json' : 'settings.json'
/** What the Google sign-in asks for: the app's own Drive files, and the hidden app data folder for settings. */
export const SIGN_IN_SCOPE = DRIVE_SCOPE + ' ' + APPDATA_SCOPE
/** The Google sign-in client for Google Drive (the Google Cloud project "Apps"). Public by design, not a secret. */
export const GOOGLE_CLIENT_ID = '840422606157-jgehf3berpq98g851bgmlinvfja8jieh.apps.googleusercontent.com'
export const FOLDER_DB = EDITION.prefix + 'folder'
export const DRIVE_RECONNECT = 'Your Google Drive sign-in has run out. Sign in again to keep saving there.'
export const DRIVE_SIGN_IN_FAILED = 'Google Drive sign-in did not finish, so your data stays where it was.'
/** Leaving the page for Google's sign-in. An object, so tests can replace `to`. */
export const nav: { to(url: string): void } = { to: (url) => window.location.assign(url) }

export const fetchFn: FetchLike = (url, init) => window.fetch(url, init)
/** The browser key for Google's file picker, set at build time; restricted by Google to the Picker and the apps' own sites. */
export const PICKER_KEY: unknown = import.meta.env.VITE_PICKER_KEY
export const DRIVE_PREFIX = EDITION.test ? 'test-' : ''
```
