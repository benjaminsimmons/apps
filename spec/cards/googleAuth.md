# googleAuth.ts

**File:** `src/shared/googleAuth.ts`
**Tests:** `tests/googleAuth.test.ts`
**Depends on:** none

## Purpose
Gets a short-lived Google access token through Google's sign-in library in the browser, so the
apps can use the user's own Google Drive. Nothing is sent to us; the token stays in the page.

## Interface
```ts
export interface TokenReply {
  access_token?: string
  error?: string
}
export interface TokenClientLike {
  requestAccessToken(): void
}
export interface GoogleLike {
  accounts: {
    oauth2: {
      initTokenClient(config: { client_id: string; scope: string; callback: (reply: TokenReply) => void }): TokenClientLike
    }
  }
}

export const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file'

export function googleTokenGetter(google: GoogleLike, clientId: string, scope: string, now: () => number): () => Promise<string>
```

## Rules
- **not-set-up**: when `clientId` is empty, the getter rejects with an `Error` whose message is `'Google sign-in is not set up yet.'` and does not call `initTokenClient`.
- **sign-in**: the first call creates a token client with `initTokenClient({ client_id: clientId, scope, callback })` and calls `requestAccessToken()`. When the callback receives an `access_token`, the call resolves to it.
- **failed**: when the callback receives no `access_token`, the call rejects with an `Error` whose message is `'Google sign-in failed: '` followed by `reply.error`, or `'cancelled'` when there is no error text.
- **reuse**: a token is reused, with no new request, for 50 minutes (3,000,000 milliseconds by `now()`) after it was received. After that the next call requests a new one. The token client is created only once.

## Shape
The callback is given once, when the client is created, so it settles whichever request is waiting:
```ts
export function googleTokenGetter(google: GoogleLike, clientId: string, scope: string, now: () => number): () => Promise<string> {
  let client: TokenClientLike | null = null
  let token = ''
  let gotAt = 0
  let waiting: { resolve: (t: string) => void; reject: (e: Error) => void } | null = null

  function onReply(reply: TokenReply): void {
    const w = waiting
    waiting = null
    if (w === null) return
    if (reply.access_token) {
      token = reply.access_token
      gotAt = now()
      w.resolve(token)
    } else {
      w.reject(new Error('Google sign-in failed: ' + (reply.error ?? 'cancelled')))
    }
  }

  return () => {
    if (clientId === '') return Promise.reject(new Error('Google sign-in is not set up yet.'))
    if (token !== '' && now() - gotAt < 3_000_000) return Promise.resolve(token)
    if (client === null) client = google.accounts.oauth2.initTokenClient({ client_id: clientId, scope, callback: onReply })
    const c = client
    return new Promise<string>((resolve, reject) => {
      waiting = { resolve, reject }
      c.requestAccessToken()
    })
  }
}
```
Never `throw` inside the callback: nothing would catch it.

## Out of scope
Loading Google's script (the page does that), signing out, refresh tokens.
