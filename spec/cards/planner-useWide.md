# planner useWide.ts

**File:** `src/planner/useWide.ts`
**Tests:** `tests/planner-ReviewPage.test.tsx`
**Depends on:** none

## Purpose
Whether the window has room for two columns, kept up to date as it changes size ("Planner: build reviews open as a short, structured page").

## Interface
```ts
export function useWide(): boolean
```

## Rules
- **wide**: true while `(min-width: 1024px)` matches; false where the browser has no `matchMedia`.

## Out of scope
Laying anything out.

## Exact code
Tested in a scratch copy; the runner applies it.

```
/** Whether the window has room for two columns, kept up to date as it changes size ("Planner: build reviews open as a short, structured page"). */
import { useSyncExternalStore } from 'react'

const WIDE = '(min-width: 1024px)'
const query = (): MediaQueryList | null => (typeof window.matchMedia === 'function' ? window.matchMedia(WIDE) : null)

function subscribe(changed: () => void): () => void {
  const q = query()
  q?.addEventListener('change', changed)
  return () => q?.removeEventListener('change', changed)
}

export function useWide(): boolean {
  return useSyncExternalStore(subscribe, () => query()?.matches === true)
}
```
