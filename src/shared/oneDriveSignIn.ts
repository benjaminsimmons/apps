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
