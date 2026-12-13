# driveSignIn.ts

**File:** `src/shared/driveSignIn.ts`
**Tests:** `tests/driveSignIn.test.ts`
**Depends on:** `src/shared/storage.ts`

## Purpose
Signs in to Google Drive by sending the whole page to Google's sign-in page and reading the reply when Google
sends it back. A pop-up window is never used, because TV browsers and installed phone apps often block them.
The sign-in (an access token) lasts about an hour and stays in this browser; nothing goes to any server of ours.

## Interface
```ts
import type { KeyValue, TextStore } from './storage.ts'

export const GOOGLE_SIGN_IN = 'https://accounts.google.com/o/oauth2/v2/auth'

/** Where a saved sign-in is kept, under the edition's prefix, for example 'apps:drive-sign-in'. */
export const SIGN_IN_ITEM = 'drive-sign-in'
/** Set to 'drive' while Google Drive is the chosen storage, under the edition's prefix. */
export const STORAGE_ITEM = 'storage'

export type SignInReply =
  | { kind: 'signed-in'; token: string; expiresAt: number; state: string }
  | { kind: 'failed'; error: string; state: string }

export function signInUrl(clientId: string, redirectUri: string, scope: string, state: string): string
export function readSignInReply(hash: string, now: number): SignInReply | null
export function saveSignIn(kv: KeyValue, prefix: string, token: string, expiresAt: number): void
export function savedToken(kv: KeyValue, prefix: string, now: number): string
export function namedStore(store: TextStore, namePrefix: string): TextStore
```

## Rules
- **url**: `signInUrl` gives `GOOGLE_SIGN_IN + '?' + new URLSearchParams({ client_id, redirect_uri, response_type: 'token', scope, include_granted_scopes: 'true', state }).toString()`, with the parameters in exactly that order.
- **reply**: `readSignInReply` reads `hash` without its leading `#` as `URLSearchParams`. With `access_token` and `expires_in` it gives `{ kind: 'signed-in', token, expiresAt: now + Number(expires_in) * 1000, state }`.
- **reply-failed**: with `error` instead, it gives `{ kind: 'failed', error, state }`.
- **reply-state**: `state` is the `state` parameter, or `'#/'` when there is none or it does not start with `#`, so a reply can never send the page somewhere odd.
- **not-a-reply**: any other hash, such as `'#/trip/settings'` or `''`, gives `null`.
- **save**: `saveSignIn` stores `JSON.stringify({ token, expiresAt })` under `prefix + SIGN_IN_ITEM`.
- **saved-token**: `savedToken` gives the stored token while `now` is more than one minute (60,000 milliseconds) before `expiresAt`; otherwise, or when nothing readable is stored, it gives `''`. It never throws, even on text that is not JSON.
- **named**: `namedStore` gives a store with the same `kind` and `label` whose `read(name)` and `write(name, text)` use `namePrefix + name` on the given store. With `namePrefix` `''` the names are unchanged.

## Shape
```ts
export function savedToken(kv: KeyValue, prefix: string, now: number): string {
  try {
    const saved = JSON.parse(kv.getItem(prefix + SIGN_IN_ITEM) ?? '') as { token?: unknown; expiresAt?: unknown }
    if (typeof saved.token === 'string' && typeof saved.expiresAt === 'number' && now < saved.expiresAt - 60_000) return saved.token
  } catch {
    // nothing readable is saved
  }
  return ''
}
```
`KeyValue` and `TextStore` are imported with `import type { KeyValue, TextStore } from './storage.ts'`. No `any`.

## Out of scope
Showing anything on screen, and choosing when to sign in (the App does both).
