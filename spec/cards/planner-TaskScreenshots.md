# planner TaskScreenshots.tsx

**File:** `src/planner/TaskScreenshots.tsx`
**Tests:** `tests/planner-TaskScreenshots.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/taskImages.ts`

## Purpose
A task's images in Task details, such as Claude's before and after screenshots: thumbnails that open full size ("Planner: show Claude's screenshots on a task").

## Interface
```tsx
import type { JSX } from 'react'
import type { Task } from './types.ts'

export interface TaskScreenshotsProps {
  task: Task
  /** Takes the image off the task; false when it could not be. Left out, there is no Remove. */
  onRemove?: (imageId: string) => boolean
}

/** The task's images as thumbnails, oldest first, each opening full size and each with Remove, which asks first; nothing when it has none. */
export function TaskScreenshots({ task, onRemove }: TaskScreenshotsProps): JSX.Element | null
```

## Rules
- **none**: when `taskImages(task)` (from `./taskImages.ts`) is empty it returns `null`.
- **thumbnails**: otherwise it renders `<section className="task-images" aria-label="Screenshots">` holding `<h3>Screenshots</h3>` and a `<ul>` with one `<li>` per image of `taskImages(task)`, in that order. Each image's name is its caption, or `'Screenshot ' + (its place, 1 first)` when the caption is `''`. Each `<li>` holds:
  - `<button type="button" className="task-image" aria-label={'Show full size: ' + name}>` holding only `<img src={image.data} alt="" />`; pressing it opens that image full size;
  - when the caption is not `''`, `<p>{image.caption}</p>`;
  - `<p className="task-image-time">{imageTime(image.at)}</p>` (`imageTime` from `./taskImages.ts`);
  - when `onRemove` is given, the remove part (**remove**, below).
- **remove** ("Planner: an Add image button in Task details that shrinks the image to fit", round 2: "Ask me to confirm before removing it"): the image being asked about is kept with `useState`, by its id (`null` for none). For an image not being asked about, the remove part is `<button type="button" className="secondary" aria-label={'Remove: ' + name}>Remove</button>`, which asks about that image. For the image being asked about it is, in place of that button, `<div className="image-remove" role="group" aria-label={'Remove ' + name + '?'}>` holding `<p>Remove this image from the task? This cannot be undone.</p>`, `<button type="button" className="danger">Yes, remove it</button>` and `<button type="button" className="secondary" autoFocus>Keep it</button>`, so the keyboard lands on the safe answer. Keep it stops asking and calls nothing. Yes, remove it calls `onRemove(image.id)` and stops asking only when that returns true; when it returns false the question stays, so the page can say why.
- **no-remove**: without `onRemove` there is no Remove (Waiting for you shows the screenshots this way).
- **full-size**: while an image is open (kept with `useState`, by its id), the section also renders, after the `<ul>`, `<div className="image-full" role="dialog" aria-label={name}>` holding `<img src={image.data} alt={name} />`, then `<p>{image.caption}</p>` when the caption is not `''`, then `<button type="button" aria-label="Close the image" autoFocus>Close</button>`, which takes the focus when the image opens, so Escape reaches the dialog and not Task details behind it. Close shuts it. On the dialog, a `keydown` of `Escape` calls `event.stopPropagation()` and shuts it, so Task details stays open.

## Out of scope
Adding images (`AddImageButton.tsx` and Claude's edit tool) and saving a removal (the page's `onRemove`, through `imageActions.ts`).

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
  task: Task
}
=======
  task: Task
  /** Takes the image off the task; false when it could not be. Left out, there is no Remove. */
  onRemove?: (imageId: string) => boolean
}
>>>>>>> REPLACE
<<<<<<< SEARCH
/** The task's images as thumbnails, oldest first, each opening full size; nothing when it has none. */
export function TaskScreenshots({ task }: TaskScreenshotsProps): JSX.Element | null {
  const [open, setOpen] = useState<string | null>(null)
  const images = taskImages(task)
=======
/** The task's images as thumbnails, oldest first, each opening full size and each with Remove, which asks first; nothing when it has none. */
export function TaskScreenshots({ task, onRemove }: TaskScreenshotsProps): JSX.Element | null {
  const [open, setOpen] = useState<string | null>(null)
  const [asking, setAsking] = useState<string | null>(null)
  const images = taskImages(task)
>>>>>>> REPLACE
<<<<<<< SEARCH
            <p className="task-image-time">{imageTime(image.at)}</p>
          </li>
=======
            <p className="task-image-time">{imageTime(image.at)}</p>
            {onRemove && (asking === image.id ? (
              <div className="image-remove" role="group" aria-label={'Remove ' + name(i) + '?'}>
                <p>Remove this image from the task? This cannot be undone.</p>
                <button type="button" className="danger" onClick={() => { if (onRemove(image.id)) setAsking(null) }}>Yes, remove it</button>
                <button type="button" className="secondary" autoFocus onClick={() => setAsking(null)}>Keep it</button>
              </div>
            ) : (
              <button type="button" className="secondary" aria-label={'Remove: ' + name(i)} onClick={() => setAsking(image.id)}>Remove</button>
            ))}
          </li>
>>>>>>> REPLACE
```
