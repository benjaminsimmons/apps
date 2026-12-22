# planner imageActions.ts

**File:** `src/planner/imageActions.ts`
**Tests:** `tests/planner-imageActions.test.ts`
**Depends on:** `src/planner/usePlanner.ts`, `src/planner/taskImages.ts`

## Purpose
The action that puts an image on a task, which Claude's edit tool calls as `attachImage` ("Planner: show Claude's screenshots on a task").

## Interface
```ts
import type { Change } from './usePlanner.ts'

export interface ImageActions {
  /** Adds the image (a PNG or JPEG data URL of at most 80 KB) to the task with its caption; false when it could not be added. */
  attachImage(taskId: string, image: string, caption: string): boolean
}

export function imageActions(run: (change: Change, replaceUnreadable?: boolean) => boolean, newId: () => string): ImageActions
```

## Rules
- **attach**: `attachImage(taskId, image, caption)` returns `run((data, now) => addImage(data, taskId, image, caption, now, newId))`, with `addImage` from `./taskImages.ts`.
- The file has exactly the imports `import type { Change } from './usePlanner.ts'` and `import { addImage } from './taskImages.ts'`, in that form, and each export has the comment shown.

## Out of scope
Reading image files, which the edit tool does.
