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

## Out of scope
Loading Google's script (the page does that), signing out, refresh tokens.
