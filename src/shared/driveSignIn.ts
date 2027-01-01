import type { KeyValue, TextStore } from './storage.ts'

export const GOOGLE_SIGN_IN = 'https://accounts.google.com/o/oauth2/v2/auth'

/** Where a saved Google sign-in is kept, under the edition's prefix, for example 'apps:drive-sign-in'. */
export const SIGN_IN_ITEM = 'drive-sign-in'
/** Set to 'drive', 'folder' or 'onedrive' while that is the chosen storage, under the edition's prefix. */
export const STORAGE_ITEM = 'storage'

export type SignInReply =
  | { kind: 'signed-in'; token: string; expiresAt: number; state: string }
  | { kind: 'failed'; error: string; state: string }

export function signInUrl(clientId: string, redirectUri: string, scope: string, state: string): string {
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'token',
    scope,
    include_granted_scopes: 'true',
    state
  })
  return GOOGLE_SIGN_IN + '?' + params.toString()
}

export function readSignInReply(hash: string, now: number): SignInReply | null {
  if (!hash.startsWith('#')) return null
  const params = new URLSearchParams(hash.slice(1))
  const token = params.get('access_token')
  const error = params.get('error')
  // The page to go back to, after the app whose address the sign-in left from; anything else is not ours.
  const state = /^[a-z]*(#.*)$/.exec(params.get('state') ?? '')?.[1] ?? '#/'
  
  if (token !== null && error === null) {
    const expires_in = params.get('expires_in')
    if (expires_in === null) return null
    return {
      kind: 'signed-in',
      token,
      expiresAt: now + Number(expires_in) * 1000,
      state
    }
  } else if (error !== null) {
    return {
      kind: 'failed',
      error,
      state
    }
  }
  
  return null
}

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

export function namedStore(store: TextStore, namePrefix: string): TextStore {
  return {
    kind: store.kind,
    label: store.label,
    read(name) {
      return store.read(namePrefix + name)
    },
    write(name, text) {
      return store.write(namePrefix + name, text)
    }
  }
}
