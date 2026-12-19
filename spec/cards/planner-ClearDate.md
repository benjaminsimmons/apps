# planner ClearDate.tsx

**File:** `src/planner/ClearDate.tsx`
**Tests:** `tests/planner-ClearDate.test.tsx`
**Depends on:** none

## Purpose
The Clear button beside a date or reminder box ("You should be able to clear dates and reminders on any date and reminder fields").

## Interface
```ts
export function ClearDate({ box, what }: { box: string; what: string }): JSX.Element
```

## Rules
- **clear**: empties the box with the given id and sends an `input` event, so it works the same for a box React controls and one it does not. With the box already empty it does nothing.
- **named**: it reads `Clear`, followed by `what` for screen readers only.

## Shape
The whole file, exactly:
```tsx
import type { JSX } from 'react'

/** A Clear button for the date or reminder box with this id. `what` names the box for screen readers. */
export function ClearDate({ box, what }: { box: string; what: string }): JSX.Element {
  const clear = () => {
    const input = document.getElementById(box)
    if (!(input instanceof HTMLInputElement) || input.value === '') return
    // The browser's own setter, then an input event, so React sees it as if the user had emptied the box.
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, '')
    input.dispatchEvent(new Event('input', { bubbles: true }))
  }
  return <button type="button" className="secondary" onClick={clear}>Clear{' '}<span className="sr-only">{what}</span></button>
}
```

## Out of scope
Saving (the page passes the actions in), and the styles (`styles-planner.css`).
