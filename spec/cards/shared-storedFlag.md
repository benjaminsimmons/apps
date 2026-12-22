# shared storedFlag.ts

**File:** `src/shared/storedFlag.ts`
**Tests:** `tests/shared-storedFlag.test.tsx`
**Depends on:** none

## Purpose
An on or off choice of this device only, kept in this browser and never merged, such as Planner's hidden menu ("Grid view fills the page from the left, and the left panel can collapse").

## Rules
- **read**: `readFlag(key)` is true only when `localStorage` holds `'true'` under `key`; false when it holds anything else, nothing, or the browser refuses to read.
- **remember**: `useStoredFlag(key)` gives `[on, set]`, starting from `readFlag(key)`; `set(next)` changes it and saves `String(next)` under `key`. When the browser refuses to save, the choice still holds until the page is reloaded.

## Out of scope
Settings that follow the person to other devices, which go in the data file.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { useState } from 'react'

/** The flag kept in this browser under `key`: true only when `true` was saved, false when nothing was or the browser keeps nothing. */
export function readFlag(key: string): boolean {
  try {
    return localStorage.getItem(key) === 'true'
  } catch {
    return false
  }
}

/** An on or off choice of this device only, such as a hidden side panel, kept in this browser under `key` and never merged. */
export function useStoredFlag(key: string): [boolean, (on: boolean) => void] {
  const [on, setOn] = useState<boolean>(() => readFlag(key))
  const set = (next: boolean) => {
    setOn(next)
    try {
      localStorage.setItem(key, String(next))
    } catch {
      // The browser will not keep it; the choice still holds until the page is reloaded.
    }
  }
  return [on, set]
}
```
