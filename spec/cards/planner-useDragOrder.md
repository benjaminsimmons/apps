# planner useDragOrder.ts

**File:** `src/planner/useDragOrder.ts`
**Tests:** `tests/planner-useDragOrder.test.tsx`
**Depends on:** `src/planner/order.ts`

## Purpose
One drag-to-reorder hook for every list of things in Planner (tasks first, then lists and steps), using the
browser's own drag and drop, so a row is dragged with the mouse or a finger and dropped on another row to take
its place (#341 (Planner: drag tasks into order, keeping the arrows)). Keyboard users keep the arrows.

## Interface
```ts
import type { DragEvent } from 'react'

/** Spread onto each row's element. */
export interface DragRowProps {
  draggable: true
  onDragStart: (e: DragEvent) => void
  onDragOver: (e: DragEvent) => void
  onDrop: (e: DragEvent) => void
  onDragEnd: () => void
}

export interface DragOrder {
  /** The id being dragged, or null. */
  dragging: string | null
  /** The id of the row the dragged one is over, or null. */
  over: string | null
  rowProps(id: string): DragRowProps
}

/** `order` is the ids as shown; `onOrder` gets the new order after a drop that changes it. */
export function useDragOrder(order: string[], onOrder: (ids: string[]) => void, kind?: string): DragOrder
```

## Rules
- **start**: `onDragStart` sets `dragging` to the row's id, and when the event has a `dataTransfer` sets
  `effectAllowed = 'move'` and `setData('text/plain', id)`, and, when `kind` is given, also `setData('application/x-planner-' + kind, id)`,
  so another part of the page can tell what was dropped on it (#338 (Planner: drag a task onto another list to move it)). jsdom has no `dataTransfer`, so check it first.
- **over**: `onDragOver` calls `e.preventDefault()` (without it the browser refuses the drop) and sets `over` to the row's id.
- **drop**: `onDrop` calls `e.preventDefault()`; when something is being dragged and the new order from
  `dropOn(order, dragging, id)` differs from `order`, it calls `onOrder` with it once; then `dragging` and `over` go back to null.
- **drop-self**: dropping a row on itself, or a drop with nothing being dragged, does not call `onOrder`.
- **end**: `onDragEnd` sets `dragging` and `over` back to null, so a drag let go outside the rows leaves nothing highlighted.

## Shape
```ts
import { useState } from 'react'
import type { DragEvent } from 'react'
import { dropOn } from './order.ts'
```
State is two `useState<string | null>(null)` values, `dragging` and `over`.

## Out of scope
What the rows look like (the components and the stylesheet); saving the order (the caller's `onOrder`).
