# planner ListResizer.tsx

**File:** `src/planner/ListResizer.tsx`
**Tests:** `tests/planner-ListResizer.test.tsx`
**Depends on:** `src/planner/PanelResizer.tsx`

## Purpose
The handle on the right edge of the list panel, which makes the panel wider or narrower so long list names show
in full (#340 (Planner: a resizable list panel, so full list names show)). It can be dragged, or moved with the
arrow keys, so it never needs a mouse. The width is remembered in this browser.

## Interface
```ts
import type { JSX } from 'react'

export const LIST_WIDTH_KEY = 'planner-list-width'
export const DEFAULT_LIST_WIDTH = 256
export const MIN_LIST_WIDTH = 160
export const MAX_LIST_WIDTH = 480

export function clampWidth(width: number): number
export function useListWidth(): [number, (width: number) => void]

export interface ListResizerProps {
  width: number
  onChange: (width: number) => void
}

export function ListResizer(props: ListResizerProps): JSX.Element
```

## Rules
- **clamp**: `clampWidth` rounds to a whole number and keeps it between `MIN_LIST_WIDTH` and `MAX_LIST_WIDTH`; a value that is not a finite number gives `DEFAULT_LIST_WIDTH`. Examples: `100` gives `160`, `300.4` gives `300`, `900` gives `480`, `NaN` gives `256`.
- **stored-width**: `useListWidth` starts from `clampWidth(Number(localStorage.getItem(LIST_WIDTH_KEY)))` when that key is set, else `DEFAULT_LIST_WIDTH`, read once with the function form of `useState`. Its setter clamps the width, keeps it, and writes it to `localStorage` under `LIST_WIDTH_KEY` as text.
- **handle**: `ListResizer` renders one `<div className="list-resizer" role="separator" aria-orientation="vertical" aria-label="Resize the list panel" tabIndex={0}>` with `aria-valuemin={MIN_LIST_WIDTH}`, `aria-valuemax={MAX_LIST_WIDTH}` and `aria-valuenow={width}`. It has no children.
- **keys**: on `keydown`, `ArrowRight` calls `onChange(clampWidth(width + 16))`, `ArrowLeft` calls `onChange(clampWidth(width - 16))`, and `Home` calls `onChange(DEFAULT_LIST_WIDTH)`; each of these calls `preventDefault()`. Other keys do nothing.
- **drag**: on `pointerdown` it remembers the pointer's `clientX` and the `width`, and adds `pointermove` and `pointerup` listeners to `window`; each `pointermove` calls `onChange(clampWidth(start width + event.clientX - start clientX))`, and `pointerup` removes both listeners. Example: width 256, pointer down at 300 and moved to 350 calls `onChange(306)`.
- **wrapper**: the file imports from `./PanelResizer.tsx` and has no event listener code of its own; a test reads the source to check.

## Shape
This file is a thin wrapper over `PanelResizer.tsx`, never a copy of its code (#345 (Planner: a roomier Task details panel)):
```tsx
import type { JSX } from 'react'
import { PanelResizer, clampTo, useStoredWidth, type WidthLimits } from './PanelResizer.tsx'

const LIMITS: WidthLimits = { min: MIN_LIST_WIDTH, max: MAX_LIST_WIDTH, dflt: DEFAULT_LIST_WIDTH }
export function clampWidth(width: number): number { return clampTo(width, LIMITS) }
export function useListWidth(): [number, (width: number) => void] { return useStoredWidth(LIST_WIDTH_KEY, LIMITS) }
export function ListResizer(props: ListResizerProps): JSX.Element {
  return <PanelResizer width={props.width} onChange={props.onChange} limits={LIMITS} className="list-resizer" label="Resize the list panel" edge="right" />
}
```
The constants and `ListResizerProps` are declared above these, as in the Interface.

## Out of scope
Showing or hiding the panel, the stylesheet (which places the handle and hides it on a phone).
