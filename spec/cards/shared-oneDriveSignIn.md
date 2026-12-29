# shared oneDriveSignIn.ts

**File:** `src/shared/oneDriveSignIn.ts`
**Tests:** `tests/shared-oneDriveSignIn.test.ts`
**Depends on:** `src/shared/storage.ts`

## Purpose
Signs in to OneDrive by sending the whole page to Microsoft's sign-in page, as Google Drive does with Google's.
Before leaving, the app notes which service it went to, so the reply that comes back is kept as the right one.
Microsoft's reply has the same shape as Google's, so `readSignInReply` in `src/shared/driveSignIn.ts` reads it.

## Interface
```ts
import type { KeyValue } from './storage.ts'

export const MICROSOFT_SIGN_IN = 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize'
/** Only the apps' own folder in the person's OneDrive. */
export const ONEDRIVE_SCOPE = 'Files.ReadWrite.AppFolder'
/** Where a saved OneDrive sign-in is kept, under the edition's prefix, for example 'apps:onedrive-sign-in'. */
export const ONEDRIVE_SIGN_IN_ITEM = 'onedrive-sign-in'
/** Which service the page left to sign in with, under the edition's prefix. */
export const SIGN_IN_FOR_ITEM = 'sign-in-for'

export type SignInService = 'drive' | 'onedrive'

/** `KeyValue` that can also remove an item, as `window.localStorage` can. */
export interface KeyValueRemove extends KeyValue {
  removeItem(key: string): void
}

export function oneDriveSignInUrl(clientId: string, redirectUri: string, state: string): string
export function markSignIn(kv: KeyValue, prefix: string, service: SignInService): void
export function takeSignInFor(kv: KeyValueRemove, prefix: string): SignInService
```

## Rules
- **url**: `oneDriveSignInUrl` gives `MICROSOFT_SIGN_IN + '?' + new URLSearchParams({ client_id: clientId, response_type: 'token', redirect_uri: redirectUri, scope: ONEDRIVE_SCOPE, response_mode: 'fragment', state }).toString()`, with the parameters in exactly that order. Example: `oneDriveSignInUrl('made-up-client', 'https://example.test/apps/', '#/trip/settings')` gives `MICROSOFT_SIGN_IN + '?client_id=made-up-client&response_type=token&redirect_uri=https%3A%2F%2Fexample.test%2Fapps%2F&scope=Files.ReadWrite.AppFolder&response_mode=fragment&state=%23%2Ftrip%2Fsettings'`.
- **mark**: `markSignIn(kv, prefix, service)` sets `prefix + SIGN_IN_FOR_ITEM` to `service`.
- **take**: `takeSignInFor(kv, prefix)` gives `'onedrive'` only when `prefix + SIGN_IN_FOR_ITEM` is exactly `'onedrive'`, and `'drive'` otherwise (nothing saved, or anything else), so a Google sign-in started before this change still counts as Google's. It always removes that item, so a reply is never read twice.
- **names**: `ONEDRIVE_SIGN_IN_ITEM` is `'onedrive-sign-in'`, `SIGN_IN_FOR_ITEM` is `'sign-in-for'` and `ONEDRIVE_SCOPE` is `'Files.ReadWrite.AppFolder'`.

## Out of scope
Reading the reply (`readSignInReply`), saving the token (`saveSignIn` with `ONEDRIVE_SIGN_IN_ITEM`), and leaving the page (`nav.to` in `src/useAppStore.ts`).

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { KeyValue } from './storage.ts'

export const MICROSOFT_SIGN_IN = 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize'
/** Only the apps' own folder in the person's OneDrive. */
export const ONEDRIVE_SCOPE = 'Files.ReadWrite.AppFolder'
/** Where a saved OneDrive sign-in is kept, under the edition's prefix, for example 'apps:onedrive-sign-in'. */
export const ONEDRIVE_SIGN_IN_ITEM = 'onedrive-sign-in'
/** Which service the page left to sign in with, under the edition's prefix. */
export const SIGN_IN_FOR_ITEM = 'sign-in-for'

export type SignInService = 'drive' | 'onedrive'

/** `KeyValue` that can also remove an item, as `window.localStorage` can. */
export interface KeyValueRemove extends KeyValue {
  removeItem(key: string): void
}

export function oneDriveSignInUrl(clientId: string, redirectUri: string, state: string): string {
  const params = new URLSearchParams({
    client_id: clientId,
    response_type: 'token',
    redirect_uri: redirectUri,
    scope: ONEDRIVE_SCOPE,
    response_mode: 'fragment',
    state,
  })
  return MICROSOFT_SIGN_IN + '?' + params.toString()
}

export function markSignIn(kv: KeyValue, prefix: string, service: SignInService): void {
  kv.setItem(prefix + SIGN_IN_FOR_ITEM, service)
}

/** Which service a sign-in reply came from; a reply with no note counts as Google's. The note is removed. */
export function takeSignInFor(kv: KeyValueRemove, prefix: string): SignInService {
  const saved = kv.getItem(prefix + SIGN_IN_FOR_ITEM)
  kv.removeItem(prefix + SIGN_IN_FOR_ITEM)
  return saved === 'onedrive' ? 'onedrive' : 'drive'
}
```
