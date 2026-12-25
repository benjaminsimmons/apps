# planner HideDoneSwitch.tsx

**File:** `src/planner/HideDoneSwitch.tsx`
**Tests:** `tests/planner-HideDoneSwitch.test.tsx`
**Depends on:** `src/planner/hideDone.ts`

## Purpose
The "Hide completed tasks" switch, and the hook that keeps each place's choice (a list's page, or the search page) in this browser.

## Interface
```ts
import type { JSX } from 'react'

/** Whether `place` hides its completed tasks on this device, and a way to change it. */
export function useHideDone(place: string): [boolean, (hide: boolean) => void]

export interface HideDoneSwitchProps {
  /** True while completed tasks are hidden. */
  hide: boolean
  onHide: (hide: boolean) => void
}

export function HideDoneSwitch(props: HideDoneSwitchProps): JSX.Element
```

## Rules
- **switch** ("Lists filters and search should  should optionally hide completed or not include them including in count totals displayed"): a `<div className="check hide-done">` holding an `<input id="hide-done" type="checkbox" role="switch">`, then a `<label htmlFor="hide-done">` reading `Hide completed tasks`. The switch is checked while `hide` is true, and changing it calls `onHide` with its new checked value. It has no `required` attribute and no other browser validation.
- **remember**: `useHideDone(place)` holds every hidden place, starting from `readHideDone(localStorage.getItem(HIDE_DONE_ITEM))`, and gives `places.includes(place)`. Its setter reads the kept places again, applies `setHideDone(kept, place, hide)`, saves the result as JSON under `HIDE_DONE_ITEM`, and holds it. Because the hook holds every place, a page that keeps the same hook while its `place` changes (a list page moving to another list) shows the new place's own choice.
- **no-storage**: when the browser refuses to read, nothing is hidden. When it refuses to save, the choice still holds until the page is reloaded. Neither one throws.

## Shape
```tsx
const read = (): string[] => {
  try { return readHideDone(localStorage.getItem(HIDE_DONE_ITEM)) } catch { return [] }
}

export function useHideDone(place: string): [boolean, (hide: boolean) => void] {
  const [places, setPlaces] = useState<string[]>(read)
  const set = (hide: boolean) => {
    const next = setHideDone(read(), place, hide)
    try { localStorage.setItem(HIDE_DONE_ITEM, JSON.stringify(next)) } catch { /* kept until reload */ }
    setPlaces(next)
  }
  return [places.includes(place), set]
}
```

## Out of scope
Which tasks are left to show (`withoutDone` in `hideDone.ts`), and where the switch goes on each page.

## Exact code
Tested in a scratch copy; the runner applies it.

```
/** The "Hide completed tasks" switch, and the hook that keeps each place's choice in this browser
 * ("Lists filters and search should  should optionally hide completed or not include them including in count totals displayed"). */
import { useState, type JSX } from 'react'
import { HIDE_DONE_ITEM, readHideDone, setHideDone } from './hideDone.ts'

const read = (): string[] => {
  try { return readHideDone(localStorage.getItem(HIDE_DONE_ITEM)) } catch { return [] }
}

/** Whether `place` hides its completed tasks on this device, and a way to change it. */
export function useHideDone(place: string): [boolean, (hide: boolean) => void] {
  const [places, setPlaces] = useState<string[]>(read)
  const set = (hide: boolean) => {
    const next = setHideDone(read(), place, hide)
    try { localStorage.setItem(HIDE_DONE_ITEM, JSON.stringify(next)) } catch { /* kept until reload */ }
    setPlaces(next)
  }
  return [places.includes(place), set]
}

export interface HideDoneSwitchProps {
  /** True while completed tasks are hidden. */
  hide: boolean
  onHide: (hide: boolean) => void
}

export function HideDoneSwitch({ hide, onHide }: HideDoneSwitchProps): JSX.Element {
  return (
    <div className="check hide-done">
      <input id="hide-done" type="checkbox" role="switch" checked={hide} onChange={(e) => onHide(e.target.checked)} />
      <label htmlFor="hide-done">Hide completed tasks</label>
    </div>
  )
}
```
