# menu navPanel.ts

**File:** `src/menu/navPanel.ts`
**Tests:** `tests/menu-navPanel.test.ts`
**Depends on:** none

## Purpose
Whether the Menu planner's left menu is hidden on a computer, remembered in this browser, so the page can take the
whole width ("Menu planner: collapse and show the left panel"). A setting of this device only: it is never saved with
the meals or merged, so it has no change time.

## Interface
```ts
export const NAV_HIDDEN_KEY = 'menu-nav-hidden'

export function useNavHidden(): [boolean, (hidden: boolean) => void]
```

## Rules
- **key**: `NAV_HIDDEN_KEY` is `'menu-nav-hidden'`.
- **starts-shown**: with nothing saved, the menu is shown (`false`).
- **remembers**: the setter changes the state and writes `'true'` or `'false'` to `localStorage` under `NAV_HIDDEN_KEY`; the next use of the hook starts from it.
- **only-true-hides**: only the saved text `'true'` hides the menu; anything else shows it.
- **storage-fails**: when `localStorage` throws on reading or writing, the menu starts shown and the setter still changes the state.

## Out of scope
The buttons and the stylesheet.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { useState } from 'react'

/** Where this browser remembers that the Menu planner's left menu is hidden. A setting of this device only, never merged. */
export const NAV_HIDDEN_KEY = 'menu-nav-hidden'

function readHidden(): boolean {
  try {
    return localStorage.getItem(NAV_HIDDEN_KEY) === 'true'
  } catch {
    return false
  }
}

/** Whether the left menu is hidden on a computer, and a setter that remembers the choice in this browser. */
export function useNavHidden(): [boolean, (hidden: boolean) => void] {
  const [hidden, setHidden] = useState<boolean>(readHidden)
  const set = (next: boolean) => {
    setHidden(next)
    try {
      localStorage.setItem(NAV_HIDDEN_KEY, String(next))
    } catch {
      // The browser will not keep it; the menu still hides until the page is reloaded.
    }
  }
  return [hidden, set]
}
```
