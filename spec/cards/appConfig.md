# appConfig.ts

**File:** `src/appConfig.ts`
**Tests:** `tests/appConfig.test.ts`
**Depends on:** `src/shared/edition.ts`, `src/shared/driveStore.ts`, `src/shared/googleAuth.ts`, `src/shared/userSettings.ts`, `src/shared/driveSignIn.ts`, `src/shared/oneDriveSignIn.ts`, `src/shared/aiLog.ts`, `src/shared/router.ts`

## Purpose
The names, addresses and small start-up steps that `App.tsx` and its hooks share, including taking a Google Drive
or OneDrive sign-in reply from the address.

## Interface
```ts
import { EDITION } from './shared/edition.ts'
import type { FetchLike } from './shared/driveStore.ts'
import { DRIVE_SCOPE } from './shared/googleAuth.ts'
import { APPDATA_SCOPE } from './shared/userSettings.ts'
import { readSignInReply, saveSignIn, STORAGE_ITEM, type SignInReply } from './shared/driveSignIn.ts'
import { ONEDRIVE_SIGN_IN_ITEM, takeSignInFor, type SignInService } from './shared/oneDriveSignIn.ts'
import { loggingFetch, type LogStore } from './shared/aiLog.ts'
import { parseHash } from './shared/router.ts'

/** A sign-in reply, with the service it came from. */
export type TakenSignIn = SignInReply & { service: SignInService }

export function devGeminiKey(): string
export function takeSignInReply(): TakenSignIn | null
export const GEMINI_KEY = EDITION.prefix + 'gemini-key'
export const SETTINGS_FILE = EDITION.test ? 'test-settings.json' : 'settings.json'
export const SIGN_IN_SCOPE = DRIVE_SCOPE + ' ' + APPDATA_SCOPE
export const GOOGLE_CLIENT_ID = '840422606157-jgehf3berpq98g851bgmlinvfja8jieh.apps.googleusercontent.com'
/** The Microsoft sign-in client for OneDrive. Public by design, not a secret. `''` until it is registered, which hides Use OneDrive. */
export const MICROSOFT_CLIENT_ID = ''
export const FOLDER_DB = EDITION.prefix + 'folder'
export const DRIVE_RECONNECT = 'Your Google Drive sign-in has run out. Sign in again to keep saving there.'
export const DRIVE_SIGN_IN_FAILED = 'Google Drive sign-in did not finish, so your data stays where it was.'
export const ONEDRIVE_RECONNECT = 'Your OneDrive sign-in has run out. Sign in again to keep saving there.'
export const ONEDRIVE_SIGN_IN_FAILED = 'OneDrive sign-in did not finish, so your data stays where it was.'
export const nav: { to(url: string): void } = { to: (url) => window.location.assign(url) }
export const AI_LOG_KEY = EDITION.prefix + 'ai-log'
export const browserStore: LogStore
export const fetchFn: FetchLike
export const PICKER_KEY: unknown = import.meta.env.VITE_PICKER_KEY
export const DRIVE_PREFIX = EDITION.test ? 'test-' : ''
```

## Rules
- **ai-log**: `AI_LOG_KEY` is `EDITION.prefix + 'ai-log'`; `browserStore` is an object whose `getItem`, `setItem` and `removeItem` call `window.localStorage` only when used; `fetchFn` is `loggingFetch((url, init) => window.fetch(url, init), browserStore, AI_LOG_KEY, () => new Date(), () => parseHash(window.location.hash).app)`, so every Gemini call in every app is logged ("Apps: an AI usage log of what was sent to and received from Gemini, with token counts and cost estimates").
- **dev-key**: `devGeminiKey()` (module level, exported) returns `import.meta.env.VITE_GEMINI_TEST_KEY`, trimmed, when `import.meta.env.DEV` is true and that value is a string, otherwise `''`. It lets a developer's own key in the git-ignored `.env.local` fill in the key on the local dev server only. It is never written to `localStorage`, and in a production build (`DEV` false) it is always `''`.
- **sign-in-reply**: `takeSignInReply` (module level) calls `readSignInReply(window.location.hash, Date.now())`; when that is null it returns null and changes nothing (the `SIGN_IN_FOR_ITEM` item is left alone). Otherwise it calls `takeSignInFor(window.localStorage, EDITION.prefix)` to learn the service. For a `'signed-in'` reply from `'onedrive'` it calls `saveSignIn(window.localStorage, EDITION.prefix, token, expiresAt, ONEDRIVE_SIGN_IN_ITEM)` and sets `EDITION.prefix + STORAGE_ITEM` to `'onedrive'`; from `'drive'` it calls `saveSignIn(window.localStorage, EDITION.prefix, token, expiresAt)` and sets that item to `'drive'`. A `'failed'` reply saves nothing. For any reply it then calls `window.history.replaceState(null, '', window.location.pathname + window.location.search + reply.state)`, so the address goes back to the page the user was on and the token never stays in the address, and returns `{ ...reply, service }`.
- **onedrive-names**: `ONEDRIVE_RECONNECT` and `ONEDRIVE_SIGN_IN_FAILED` are exactly the sentences above; `MICROSOFT_CLIENT_ID` is a string, `''` until the Microsoft app is registered.

## Shape
```ts
export function takeSignInReply(): TakenSignIn | null {
  const reply = readSignInReply(window.location.hash, Date.now())
  if (reply === null) return null
  const service = takeSignInFor(window.localStorage, EDITION.prefix)
  if (reply.kind === 'signed-in') {
    if (service === 'onedrive') saveSignIn(window.localStorage, EDITION.prefix, reply.token, reply.expiresAt, ONEDRIVE_SIGN_IN_ITEM)
    else saveSignIn(window.localStorage, EDITION.prefix, reply.token, reply.expiresAt)
    window.localStorage.setItem(EDITION.prefix + STORAGE_ITEM, service)
  }
  window.history.replaceState(null, '', window.location.pathname + window.location.search + reply.state)
  return { ...reply, service }
}
```

## Out of scope
Using them, which is in the files that import them.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { readSignInReply, saveSignIn, STORAGE_ITEM, type SignInReply } from './shared/driveSignIn.ts'
import { loggingFetch, type LogStore } from './shared/aiLog.ts'
=======
import { readSignInReply, saveSignIn, STORAGE_ITEM, type SignInReply } from './shared/driveSignIn.ts'
import { ONEDRIVE_SIGN_IN_ITEM, takeSignInFor, type SignInService } from './shared/oneDriveSignIn.ts'
import { loggingFetch, type LogStore } from './shared/aiLog.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
export function takeSignInReply(): SignInReply | null {
=======
/** A sign-in reply, with the service it came from. */
export type TakenSignIn = SignInReply & { service: SignInService }

/** Takes a Google Drive or OneDrive sign-in reply from the address, keeps it, and puts the address back. */
export function takeSignInReply(): TakenSignIn | null {
>>>>>>> REPLACE
<<<<<<< SEARCH
  if (reply === null) return null
  if (reply.kind === 'signed-in') {
    saveSignIn(window.localStorage, EDITION.prefix, reply.token, reply.expiresAt)
    window.localStorage.setItem(EDITION.prefix + STORAGE_ITEM, 'drive')
=======
  if (reply === null) return null
  const service = takeSignInFor(window.localStorage, EDITION.prefix)
  if (reply.kind === 'signed-in') {
    if (service === 'onedrive') saveSignIn(window.localStorage, EDITION.prefix, reply.token, reply.expiresAt, ONEDRIVE_SIGN_IN_ITEM)
    else saveSignIn(window.localStorage, EDITION.prefix, reply.token, reply.expiresAt)
    window.localStorage.setItem(EDITION.prefix + STORAGE_ITEM, service)
>>>>>>> REPLACE
<<<<<<< SEARCH
  return reply
=======
  return { ...reply, service }
>>>>>>> REPLACE
<<<<<<< SEARCH
export const GOOGLE_CLIENT_ID = '840422606157-jgehf3berpq98g851bgmlinvfja8jieh.apps.googleusercontent.com'
export const FOLDER_DB = EDITION.prefix + 'folder'
=======
export const GOOGLE_CLIENT_ID = '840422606157-jgehf3berpq98g851bgmlinvfja8jieh.apps.googleusercontent.com'
/** The Microsoft sign-in client for OneDrive. Public by design, not a secret. `''` until it is registered, which hides Use OneDrive. */
export const MICROSOFT_CLIENT_ID: string = ''
export const FOLDER_DB = EDITION.prefix + 'folder'
>>>>>>> REPLACE
<<<<<<< SEARCH
/** Leaving the page for Google's sign-in. An object, so tests can replace `to`. */
=======
export const ONEDRIVE_RECONNECT = 'Your OneDrive sign-in has run out. Sign in again to keep saving there.'
export const ONEDRIVE_SIGN_IN_FAILED = 'OneDrive sign-in did not finish, so your data stays where it was.'
/** Leaving the page for Google's or Microsoft's sign-in. An object, so tests can replace `to`. */
>>>>>>> REPLACE
```
