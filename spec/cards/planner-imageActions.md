# planner imageActions.ts

**File:** `src/planner/imageActions.ts`
**Tests:** `tests/planner-imageActions.test.ts`
**Depends on:** `src/planner/usePlanner.ts`, `src/planner/taskImages.ts`

## Purpose
The actions that put an image on a task, which Claude's edit tool calls as `attachImage` ("Planner: show Claude's screenshots on a task"), and take one off, which the Remove button and the edit tool's `removeImage` call use ("Planner: an Add image button in Task details that shrinks the image to fit", round 2).

## Interface
```ts
import type { Change } from './usePlanner.ts'

export interface ImageActions {
  /** Adds the image (a PNG or JPEG data URL of at most 80 KB) to the task with its caption; false when it could not be added. */
  attachImage(taskId: string, image: string, caption: string): boolean
  /** Takes the image off the task; false when it could not be saved. */
  removeImage(taskId: string, imageId: string): boolean
}

export function imageActions(run: (change: Change, replaceUnreadable?: boolean) => boolean, newId: () => string): ImageActions
```

## Rules
- **attach**: `attachImage(taskId, image, caption)` returns `run((data, now) => addImage(data, taskId, image, caption, now, newId))`, with `addImage` from `./taskImages.ts`.
- **remove**: `removeImage(taskId, imageId)` returns `run((data, now) => withoutImage(data, taskId, imageId, now))`, with `withoutImage` from `./taskImages.ts`.
- The file has exactly the imports `import type { Change } from './usePlanner.ts'` and `import { addImage, withoutImage } from './taskImages.ts'`, in that form, and each export has the comment shown.

## Out of scope
Reading image files, which the edit tool does.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { addImage } from './taskImages.ts'
=======
import { addImage, withoutImage } from './taskImages.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
  attachImage(taskId: string, image: string, caption: string): boolean
}
=======
  attachImage(taskId: string, image: string, caption: string): boolean
  /** Takes the image off the task; false when it could not be saved. */
  removeImage(taskId: string, imageId: string): boolean
}
>>>>>>> REPLACE
<<<<<<< SEARCH
/** 
 * The action that puts an image on a task, which Claude's edit tool calls as `attachImage` ("Planner: show Claude's screenshots on a task").
=======
/**
 * The actions that put an image on a task, which Claude's edit tool calls as `attachImage` ("Planner: show Claude's screenshots on a task"), and take one off.
>>>>>>> REPLACE
<<<<<<< SEARCH
    }
=======
    },
    removeImage(taskId, imageId) {
      return run((data, now) => withoutImage(data, taskId, imageId, now))
    },
>>>>>>> REPLACE
```
