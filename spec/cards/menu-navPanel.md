# menu navPanel.ts

**File:** `src/menu/navPanel.ts`
**Tests:** `tests/menu-navPanel.test.ts`
**Depends on:** `src/shared/storedFlag.ts`

## Purpose
Whether the Menu planner's left menu is hidden on a computer, remembered in this browser, so the page can take the
whole width ("Menu planner: collapse and show the left panel"). A setting of this device only: it is never saved with
the meals or merged, so it has no change time. It uses the shared on or off hook (`useStoredFlag`), the same one
Planner's Hide menu uses, and stores nothing itself.

## Interface
```ts
import { useStoredFlag } from '../shared/storedFlag.ts'

/** Where this browser remembers that the Menu planner's left menu is hidden. A setting of this device only, never merged. */
export const NAV_HIDDEN_KEY = 'menu-nav-hidden'

/** Whether the left menu is hidden on a computer, and a setter that remembers the choice in this browser. */
export function useNavHidden(): [boolean, (hidden: boolean) => void]
```

## Rules
- **key**: `NAV_HIDDEN_KEY` is `'menu-nav-hidden'`.
- **shared**: `useNavHidden()` returns `useStoredFlag(NAV_HIDDEN_KEY)` as it stands; the file has no `useState`, no `localStorage` and no `try` of its own.
- **starts-shown**: with nothing saved, the menu is shown (`false`).
- **remembers**: the setter changes the state and writes `'true'` or `'false'` to `localStorage` under `NAV_HIDDEN_KEY`; the next use of the hook starts from it.
- **only-true-hides**: only the saved text `'true'` hides the menu; anything else shows it.
- **storage-fails**: when `localStorage` throws on reading or writing, the menu starts shown and the setter still changes the state.

## Shape
```ts
export function useNavHidden(): [boolean, (hidden: boolean) => void] {
  return useStoredFlag(NAV_HIDDEN_KEY)
}
```

## Out of scope
The buttons, the stylesheet and `MenuApp.tsx`, which keeps calling `useNavHidden()` as before. Any change to `src/shared/storedFlag.ts`.
