# planner useTaskDrop.ts

**File:** `src/planner/useTaskDrop.ts`
**Tests:** `tests/planner-useTaskDrop.test.tsx`
**Depends on:** none

## Purpose
The drop half of dragging a task: a box that takes a task dragged from a list, a grid or search
results, highlighted while the task is over it. Shared by the Focus plan box at the top of the menu
and each plan in sprint planning mode ("Have a sprint planning mode").

## Interface
```ts
import type { DragEvent } from 'react'

export const TASK_TYPE = 'application/x-planner-task'

export interface TaskDrop {
  /** True while a dragged task is over the box. */
  over: boolean
  /** Spread onto the box's element. */
  props: {
    onDragOver: (e: DragEvent) => void
    onDragLeave: () => void
    onDrop: (e: DragEvent) => void
  }
}

export function useTaskDrop(onTask?: (taskId: string) => void): TaskDrop
```

## Rules
- **task-drop**: `onDragOver` does nothing when `onTask` is undefined or `Array.from(e.dataTransfer.types)` does not include `TASK_TYPE`; otherwise it calls `e.preventDefault()` and sets `over` true. `onDragLeave` sets `over` false.
- **drop**: `onDrop` sets `over` false, then does nothing more unless `onTask` is given, the types include `TASK_TYPE` and `e.dataTransfer.getData(TASK_TYPE)` is not `''`; then it calls `e.preventDefault()` and `onTask(taskId)`.
- **state**: `over` is `useState(false)` from React.

## Shape
```ts
import { useState, type DragEvent } from 'react'

export const TASK_TYPE = 'application/x-planner-task'

const hasTask = (e: DragEvent) => Array.from(e.dataTransfer.types).includes(TASK_TYPE)
```

## Out of scope
Starting a drag; reordering.
