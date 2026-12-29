# driveSignIn.ts

**File:** `src/shared/driveSignIn.ts`
**Tests:** `tests/driveSignIn.test.ts`
**Depends on:** `src/shared/storage.ts`

## Purpose
Signs in to Google Drive by sending the whole page to Google's sign-in page and reading the reply when Google
sends it back. A pop-up window is never used, because TV browsers and installed phone apps often block them.
The sign-in (an access token) lasts about an hour and stays in this browser; nothing goes to any server of ours.
OneDrive's sign-in replies in the same shape, so it reuses `readSignInReply`, `saveSignIn` and `savedToken`, keeping its sign-in under its own item.

## Interface
```ts
import type { KeyValue, TextStore } from './storage.ts'

export const GOOGLE_SIGN_IN = 'https://accounts.google.com/o/oauth2/v2/auth'

/** Where a saved Google sign-in is kept, under the edition's prefix, for example 'apps:drive-sign-in'. */
export const SIGN_IN_ITEM = 'drive-sign-in'
/** Set to 'drive', 'folder' or 'onedrive' while that is the chosen storage, under the edition's prefix. */
export const STORAGE_ITEM = 'storage'

export type SignInReply =
  | { kind: 'signed-in'; token: string; expiresAt: number; state: string }
  | { kind: 'failed'; error: string; state: string }

export function signInUrl(clientId: string, redirectUri: string, scope: string, state: string): string
export function readSignInReply(hash: string, now: number): SignInReply | null
export function saveSignIn(kv: KeyValue, prefix: string, token: string, expiresAt: number, item?: string): void
export function savedToken(kv: KeyValue, prefix: string, now: number, item?: string): string
export function namedStore(store: TextStore, namePrefix: string): TextStore
```

## Rules
- **url**: `signInUrl` gives `GOOGLE_SIGN_IN + '?' + new URLSearchParams({ client_id, redirect_uri, response_type: 'token', scope, include_granted_scopes: 'true', state }).toString()`, with the parameters in exactly that order.
- **reply**: `readSignInReply` reads `hash` without its leading `#` as `URLSearchParams`. With `access_token` and `expires_in` it gives `{ kind: 'signed-in', token, expiresAt: now + Number(expires_in) * 1000, state }`. Other parameters, such as `token_type` or `scope`, are ignored.
- **reply-failed**: with `error` instead, it gives `{ kind: 'failed', error, state }`.
- **reply-state**: `state` is the `state` parameter, or `'#/'` when there is none or it does not start with `#`, so a reply can never send the page somewhere odd.
- **not-a-reply**: any other hash, such as `'#/trip/settings'` or `''`, gives `null`.
- **save**: `saveSignIn` stores `JSON.stringify({ token, expiresAt })` under `prefix + item`; `item` defaults to `SIGN_IN_ITEM`.
- **saved-token**: `savedToken` reads `prefix + item` (`item` defaults to `SIGN_IN_ITEM`) and gives the stored token while `now` is more than one minute (60,000 milliseconds) before `expiresAt`; otherwise, or when nothing readable is stored, it gives `''`. It never throws, even on text that is not JSON.
- **sign-in-item**: a sign-in saved with another `item` (OneDrive's `'onedrive-sign-in'`) is kept apart: it never changes or is read as the Google sign-in, and the reverse.
- **named**: `namedStore` gives a store with the same `kind` and `label` whose `read(name)` and `write(name, text)` use `namePrefix + name` on the given store. With `namePrefix` `''` the names are unchanged.

## Shape
```ts
export function saveSignIn(kv: KeyValue, prefix: string, token: string, expiresAt: number, item: string = SIGN_IN_ITEM): void {
  kv.setItem(prefix + item, JSON.stringify({ token, expiresAt }))
}

export function savedToken(kv: KeyValue, prefix: string, now: number, item: string = SIGN_IN_ITEM): string {
  try {
    const saved = JSON.parse(kv.getItem(prefix + item) ?? '') as { token?: unknown; expiresAt?: unknown }
    if (typeof saved.token === 'string' && typeof saved.expiresAt === 'number' && now < saved.expiresAt - 60_000) return saved.token
  } catch {
    // nothing readable is saved
  }
  return ''
}
```
`KeyValue` and `TextStore` are imported with `import type { KeyValue, TextStore } from './storage.ts'`. No `any`.

## Out of scope
Showing anything on screen, choosing when to sign in (the App does both), and Microsoft's sign-in address (`src/shared/oneDriveSignIn.ts`).

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
/** Where a saved sign-in is kept, under the edition's prefix, for example 'apps:drive-sign-in'. */
=======
/** Where a saved Google sign-in is kept, under the edition's prefix, for example 'apps:drive-sign-in'. */
>>>>>>> REPLACE
<<<<<<< SEARCH
/** Set to 'drive' while Google Drive is the chosen storage, under the edition's prefix. */
=======
/** Set to 'drive', 'folder' or 'onedrive' while that is the chosen storage, under the edition's prefix. */
>>>>>>> REPLACE
<<<<<<< SEARCH
export function saveSignIn(kv: KeyValue, prefix: string, token: string, expiresAt: number): void {
  const item = JSON.stringify({ token, expiresAt })
  kv.setItem(prefix + SIGN_IN_ITEM, item)
=======
export function saveSignIn(kv: KeyValue, prefix: string, token: string, expiresAt: number, item: string = SIGN_IN_ITEM): void {
  kv.setItem(prefix + item, JSON.stringify({ token, expiresAt }))
>>>>>>> REPLACE
<<<<<<< SEARCH
export function savedToken(kv: KeyValue, prefix: string, now: number): string {
=======
export function savedToken(kv: KeyValue, prefix: string, now: number, item: string = SIGN_IN_ITEM): string {
>>>>>>> REPLACE
<<<<<<< SEARCH
    const saved = JSON.parse(kv.getItem(prefix + SIGN_IN_ITEM) ?? '') as { token?: unknown; expiresAt?: unknown }
=======
    const saved = JSON.parse(kv.getItem(prefix + item) ?? '') as { token?: unknown; expiresAt?: unknown }
>>>>>>> REPLACE
```
