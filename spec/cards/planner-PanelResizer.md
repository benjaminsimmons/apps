# planner PanelResizer.tsx

**File:** `src/planner/PanelResizer.tsx`
**Tests:** `tests/planner-PanelResizer.test.tsx`
**Depends on:** none

## Purpose
One resize handle and one remembered width for every panel in Planner: the list panel's right edge and the
details panel's left edge (#345 (Planner: a roomier Task details panel)). Dragged, or moved with the arrow keys,
so it never needs a mouse. `ListResizer.tsx` is a thin wrapper over this file, not a copy.

## Interface
```ts
import type { JSX } from 'react'

export interface WidthLimits { min: number; max: number; dflt: number }

/** Rounds `width` and keeps it within the limits; a value that is not a finite number gives `dflt`. */
export function clampTo(width: number, limits: WidthLimits): number
/** A width kept in localStorage under `key`. */
export function useStoredWidth(key: string, limits: WidthLimits): [number, (width: number) => void]

export interface PanelResizerProps {
  width: number
  onChange: (width: number) => void
  limits: WidthLimits
  className: string
  label: string
  /** Which edge of its panel the handle is on: 'right' widens to the right, 'left' widens to the left. */
  edge: 'right' | 'left'
}

export function PanelResizer(props: PanelResizerProps): JSX.Element
```

## Rules
- **clamp**: `clampTo(100, { min: 160, max: 480, dflt: 256 })` is `160`; `300.4` gives `300`; `900` gives `480`; `NaN` gives `256`.
- **stored-width**: `useStoredWidth` starts from `clampTo(Number(localStorage.getItem(key)), limits)` when that key is set, else `limits.dflt`,
  read once with the function form of `useState`. Its setter clamps the width, keeps it, and writes it to `localStorage` under `key` as a string.
- **handle**: one `<div className={className} role="separator" aria-orientation="vertical" aria-label={label} tabIndex={0}>` with
  `aria-valuemin={limits.min}`, `aria-valuemax={limits.max}` and `aria-valuenow={width}`.
- **keys**: for `edge` `right`, `ArrowRight` calls `onChange(clampTo(width + 16, limits))` and `ArrowLeft` `width - 16`; for `edge` `left` the
  two are the other way round (`ArrowLeft` widens). `Home` calls `onChange(limits.dflt)`. Each calls `preventDefault()`; other keys do nothing.
- **drag**: on `pointerdown` it remembers `clientX` and `width` and adds `pointermove` and `pointerup` listeners to `window`; each
  `pointermove` calls `onChange(clampTo(startWidth + sign * (e.clientX - startX), limits))`, where `sign` is `1` for `right` and `-1` for `left`;
  `pointerup` removes both listeners.

## Shape
Imports from React: `import { useState, type JSX, type KeyboardEvent, type PointerEvent } from 'react'`.
The key and drag handlers, exactly so (a left-edge handle widens the panel when moved left):
```tsx
const sign = props.edge === 'left' ? -1 : 1
const key = (event: KeyboardEvent<HTMLDivElement>) => {
  let next: number | null = null
  if (event.key === 'ArrowRight') next = clampTo(props.width + 16 * sign, props.limits)
  if (event.key === 'ArrowLeft') next = clampTo(props.width - 16 * sign, props.limits)
  if (event.key === 'Home') next = props.limits.dflt
  if (next === null) return
  event.preventDefault()
  props.onChange(next)
}
const down = (event: PointerEvent<HTMLDivElement>) => {
  const startX = event.clientX
  const startWidth = props.width
  const move = (e: globalThis.PointerEvent) => props.onChange(clampTo(startWidth + sign * (e.clientX - startX), props.limits))
  const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up) }
  window.addEventListener('pointermove', move)
  window.addEventListener('pointerup', up)
}
```

## Out of scope
Where the handle sits (the stylesheet), which panels have one (`ListResizer.tsx`, `PlannerApp.tsx`).
