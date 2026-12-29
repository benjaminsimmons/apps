# shared oneDriveChoice.ts

**File:** `src/shared/oneDriveChoice.ts`
**Tests:** none
**Depends on:** none

## Purpose
A React context that carries the Use OneDrive action from the app shell to the storage choices on every Settings page,
without passing it through each app.

## Interface
```ts
import { createContext } from 'react'

/** Starts the OneDrive sign-in; null when OneDrive is not set up, which hides its button. */
export const OneDriveChoiceContext = createContext<(() => void) | null>(null)
```

## Rules
- **default**: the default is null, so a Settings page outside the app shell (as in its own tests) offers no OneDrive.

## Out of scope
Everything else.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { createContext } from 'react'

/** Starts the OneDrive sign-in; null when OneDrive is not set up, which hides its button. */
export const OneDriveChoiceContext = createContext<(() => void) | null>(null)
```
