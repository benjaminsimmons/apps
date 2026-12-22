# shared Icon.tsx

**File:** `src/shared/Icon.tsx`
**Tests:** `tests/shared-Icon.test.tsx`
**Depends on:** none

## Purpose
The small outline pictures beside menu items and buttons (see `spec/design/DESIGN.md`, Icons). Drawn as inline SVG,
so no icon package or font is needed. They are decoration only: the text beside them, or a button's label, says what they mean.

## Interface
```ts
import type { JSX } from 'react'

export type IconName = 'menu' | 'close' | 'sun' | 'star' | 'calendar' | 'list' | 'target' | 'swap' | 'chart' | 'settings' | 'book' | 'info' | 'sparkle' | 'apps' | 'search' | 'repeat' | 'chevron-up' | 'chevron-down'
  | 'plane' | 'bed' | 'train' | 'car' | 'ticket' | 'pin' | 'plus' | 'wand'

export function Icon(props: { name: IconName; className?: string }): JSX.Element
```

## Rules
- **svg**: `Icon` returns one `<svg>` with `className` `'icon'`, or `'icon '` + `className` when one is given (example: `className="big"` gives `'icon big'`), `viewBox="0 0 24 24"`, `fill="none"`, `stroke="currentColor"`, `strokeWidth={2}`, `strokeLinecap="round"`, `strokeLinejoin="round"`, `aria-hidden="true"` and `focusable="false"`. No `width`, `height` or `<title>`.
- **paths**: inside the `<svg>`, one `<path d=…>` per string in that icon's entry of `PATHS`, in order, and nothing else. `PATHS` is exactly the table in the Shape (copy every string exactly).
- **inbox** ("Show what Claude is waiting for me to review and approve"): `inbox`, an in-tray: `M22 12h-6l-2 3h-4l-2-3H2` and `M5.5 5.1L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.8 4H7.2a2 2 0 0 0-1.7 1.1z`.

## Shape
```tsx
const PATHS: Record<IconName, string[]> = {
  menu: ['M4 6h16M4 12h16M4 18h16'],
  close: ['M6 6l12 12M18 6L6 18'],
  sun: ['M8 12a4 4 0 1 0 8 0a4 4 0 1 0 -8 0', 'M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4'],
  star: ['M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z'],
  calendar: ['M3 5h18v16h-18z', 'M16 3v4M8 3v4M3 11h18'],
  list: ['M9 6h11M9 12h11M9 18h11M5 6h.01M5 12h.01M5 18h.01'],
  target: ['M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0', 'M7 12a5 5 0 1 0 10 0a5 5 0 1 0 -10 0', 'M11 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0'],
  swap: ['M7 4L3 8l4 4M3 8h14M17 12l4 4-4 4M21 16H7'],
  chart: ['M3 20h18M6 16v-5M11 16V6M16 16v-8'],
  settings: ['M4 7h9M17 7h3M4 17h3M11 17h9', 'M13 7a2 2 0 1 0 4 0a2 2 0 1 0 -4 0', 'M7 17a2 2 0 1 0 4 0a2 2 0 1 0 -4 0'],
  book: ['M4 19.5V5a2 2 0 0 1 2-2h14v15H6.5A2.5 2.5 0 0 0 4 20.5V21h16'],
  info: ['M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0', 'M12 11v5M12 8h.01'],
  sparkle: ['M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z'],
  apps: ['M4 4h6v6h-6z', 'M14 4h6v6h-6z', 'M4 14h6v6h-6z', 'M14 14h6v6h-6z'],
  search: ['M4 11a7 7 0 1 0 14 0a7 7 0 1 0 -14 0', 'M20 20l-3.5-3.5'],
  repeat: ['M17 2l4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v1a4 4 0 0 1-4 4H3'],
  'chevron-up': ['M6 15l6-6 6 6'],
  'chevron-down': ['M6 9l6 6 6-6'],
  plane: ['M2 16l20-6-20-6 3 6-3 6z', 'M5 10h9'],
  bed: ['M3 18V6M3 14h18v4M21 14v-3a3 3 0 0 0-3-3h-7v6', 'M5 11a2 2 0 1 0 4 0a2 2 0 1 0 -4 0'],
  train: ['M6 3h12v13H6z', 'M6 10h12M9 19l-2 3M15 19l2 3M9 13h.01M15 13h.01'],
  car: ['M3 16v-4l2-5h14l2 5v4H3z', 'M3 12h18', 'M6 18a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0', 'M15 18a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0'],
  ticket: ['M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z', 'M14 7v10'],
  pin: ['M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11z', 'M10 10a2 2 0 1 0 4 0a2 2 0 1 0 -4 0'],
  plus: ['M12 5v14M5 12h14'],
  wand: ['M4 20L14 10', 'M17 3v4M15 5h4', 'M20 10v2M19 11h2'],
}

export function Icon(props: { name: IconName; className?: string }): JSX.Element {
  const className = props.className === undefined ? 'icon' : 'icon ' + props.className
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {PATHS[props.name].map((d, i) => <path key={i} d={d} />)}
    </svg>
  )
}
```
`PATHS` is not exported.

## Out of scope
Filled icons, sizes (the stylesheet sets the size), titles for screen readers.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
  | 'plane' | 'bed' | 'train' | 'car' | 'ticket' | 'pin' | 'plus' | 'wand'
=======
  | 'plane' | 'bed' | 'train' | 'car' | 'ticket' | 'pin' | 'plus' | 'wand' | 'inbox'
>>>>>>> REPLACE
<<<<<<< SEARCH
  wand: ['M4 20L14 10', 'M17 3v4M15 5h4', 'M20 10v2M19 11h2'],
}
=======
  wand: ['M4 20L14 10', 'M17 3v4M15 5h4', 'M20 10v2M19 11h2'],
  inbox: ['M22 12h-6l-2 3h-4l-2-3H2', 'M5.5 5.1L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.8 4H7.2a2 2 0 0 0-1.7 1.1z'],
}
>>>>>>> REPLACE
```
