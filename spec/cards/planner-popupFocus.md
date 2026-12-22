# planner popupFocus.ts

**File:** `src/planner/popupFocus.ts`
**Tests:** `tests/planner-popupFocus.test.tsx`
**Depends on:** none

## Purpose
Keeps the keyboard with a pop-up while it is open, so a keyboard or screen reader user starts inside it and never
wanders onto the page behind it ("Planner: the task details popup does not take the keyboard when it opens").
Used by the task details pop-up (`DetailPanel.tsx`); any other pop-up can use it the same way.

## Interface
```ts
import type { KeyboardEvent, RefObject } from 'react'

export interface PopupFocus<T extends HTMLElement> {
  ref: RefObject<T | null>
  /** Call for every key press in the pop-up: Tab and Shift+Tab go round its own controls, never the page behind it. */
  keepTabInside: (event: KeyboardEvent) => void
}

/** The pop-up's element takes `ref`, `tabIndex={-1}` and calls `keepTabInside` from its onKeyDown. */
export function usePopupFocus<T extends HTMLElement>(): PopupFocus<T>
```

## Rules
- **take-keyboard**: when the pop-up opens, an effect with `[]` remembers what had the keyboard (`document.activeElement`, when it is an element other than `document.body` and outside the pop-up) and focuses the pop-up's own element with `{ preventScroll: true }`. Focusing the element itself, not its first field, means a phone does not open its on-screen keyboard.
- **give-back**: when the pop-up closes (that effect's cleanup), the keyboard goes back to what it remembered, with `{ preventScroll: true }`, only when that is still on the page and the keyboard is now nowhere (null or `document.body`) or still inside the pop-up. When the person has already moved it somewhere else (a menu link, the search box), it stays there.
- **tab-inside**: `keepTabInside` acts only on Tab. The stops are the pop-up's `a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])` that are not `:disabled` and are shown (`getClientRects().length > 0`). Tab from the last stop goes to the first, and Shift+Tab from the first stop or from the pop-up itself goes to the last, each with `preventDefault()`. Any other Tab is left to the browser. With no stops it does nothing.

## Out of scope
Escape (each pop-up closes itself), a backdrop, and stopping clicks on the page behind.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { useEffect, useRef, type KeyboardEvent, type RefObject } from 'react'

/** What a pop-up needs to keep the keyboard: a ref for its outer element, and a Tab handler for its onKeyDown. */
export interface PopupFocus<T extends HTMLElement> {
  ref: RefObject<T | null>
  /** Call for every key press in the pop-up: Tab and Shift+Tab go round its own controls, never the page behind it. */
  keepTabInside: (event: KeyboardEvent) => void
}

const STOPS = 'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])'

/** The pop-up takes the keyboard when it opens, and gives it back to what opened it when it closes,
 * unless the person has already moved it somewhere else. Its element needs tabIndex={-1}. */
export function usePopupFocus<T extends HTMLElement>(): PopupFocus<T> {
  const ref = useRef<T>(null)
  useEffect(() => {
    const popup = ref.current
    const active = document.activeElement
    const opener = active instanceof HTMLElement && active !== document.body && !popup?.contains(active) ? active : null
    popup?.focus({ preventScroll: true })
    return () => {
      const now = document.activeElement
      if (opener?.isConnected && (now === null || now === document.body || popup?.contains(now))) opener.focus({ preventScroll: true })
    }
  }, [])

  const keepTabInside = (event: KeyboardEvent) => {
    const popup = ref.current
    if (event.key !== 'Tab' || popup === null) return
    const stops = Array.from(popup.querySelectorAll<HTMLElement>(STOPS)).filter((e) => !e.matches(':disabled') && e.getClientRects().length > 0)
    if (stops.length === 0) return
    const first = stops[0]
    const last = stops[stops.length - 1]
    const active = document.activeElement
    if (event.shiftKey && (active === first || active === popup)) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && active === last) {
      event.preventDefault()
      first.focus()
    }
  }
  return { ref, keepTabInside }
}
```
