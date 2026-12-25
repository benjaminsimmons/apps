# shared tokenGetter.ts

**File:** `src/shared/tokenGetter.ts`
**Tests:** `tests/shared-tokenGetter.test.ts`
**Depends on:** `src/shared/storage.ts`, `src/shared/driveSignIn.ts`

## Purpose
Gives the saved sign-in for Google Drive or OneDrive to each request, or says it has run out, so the app can ask
the person to sign in again. Both services use this one file.

## Interface
```ts
import type { KeyValue } from './storage.ts'

export function tokenGetter(
  kv: KeyValue,
  prefix: string,
  item: string,
  now: () => number,
  onMissing: () => void,
  message: string,
): () => Promise<string>
```

## Rules
- **token-saved**: each call reads `savedToken(kv, prefix, now(), item)`; when that is not `''` it resolves to it, and `onMissing` is not called.
- **token-missing**: when it is `''` (nothing saved under that item, or it runs out within a minute), it calls `onMissing()` once and rejects with `new Error(message)`.
- **token-each-call**: nothing is kept between calls, so a sign-in saved after the getter was made is used by its next call.

## Shape
```ts
import type { KeyValue } from './storage.ts'
import { savedToken } from './driveSignIn.ts'

export function tokenGetter(kv: KeyValue, prefix: string, item: string, now: () => number, onMissing: () => void, message: string): () => Promise<string> {
  return () => {
    const token = savedToken(kv, prefix, now(), item)
    if (token !== '') return Promise.resolve(token)
    onMissing()
    return Promise.reject(new Error(message))
  }
}
```

## Out of scope
Signing in, and what the notice says (`src/appConfig.ts`).

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { KeyValue } from './storage.ts'
import { savedToken } from './driveSignIn.ts'

/** Gives the saved sign-in to each request, or calls `onMissing` and rejects when it has run out. */
export function tokenGetter(kv: KeyValue, prefix: string, item: string, now: () => number, onMissing: () => void, message: string): () => Promise<string> {
  return () => {
    const token = savedToken(kv, prefix, now(), item)
    if (token !== '') return Promise.resolve(token)
    onMissing()
    return Promise.reject(new Error(message))
  }
}
```
