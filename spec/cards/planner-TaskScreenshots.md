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
}

/** The task's images as thumbnails, oldest first, each opening full size; nothing when it has none. */
export function TaskScreenshots({ task }: TaskScreenshotsProps): JSX.Element | null
```

## Rules
- **none**: when `taskImages(task)` (from `./taskImages.ts`) is empty it returns `null`.
- **thumbnails**: otherwise it renders `<section className="task-images" aria-label="Screenshots">` holding `<h3>Screenshots</h3>` and a `<ul>` with one `<li>` per image of `taskImages(task)`, in that order. Each image's name is its caption, or `'Screenshot ' + (its place, 1 first)` when the caption is `''`. Each `<li>` holds:
  - `<button type="button" className="task-image" aria-label={'Show full size: ' + name}>` holding only `<img src={image.data} alt="" />`; pressing it opens that image full size;
  - when the caption is not `''`, `<p>{image.caption}</p>`;
  - `<p className="task-image-time">{imageTime(image.at)}</p>` (`imageTime` from `./taskImages.ts`).
- **full-size**: while an image is open (kept with `useState`, by its id), the section also renders, after the `<ul>`, `<div className="image-full" role="dialog" aria-label={name}>` holding `<img src={image.data} alt={name} />`, then `<p>{image.caption}</p>` when the caption is not `''`, then `<button type="button" aria-label="Close the image" autoFocus>Close</button>`, which takes the focus when the image opens, so Escape reaches the dialog and not Task details behind it. Close shuts it. On the dialog, a `keydown` of `Escape` calls `event.stopPropagation()` and shuts it, so Task details stays open.

## Out of scope
Adding or removing images, which only Claude's edit tool does.

## Exact code
Tested in a scratch copy; the runner applies it.

```
/** A task's images in Task details, such as Claude's before and after screenshots: thumbnails that open full size ("Planner: show Claude's screenshots on a task"). */
import { useState, type JSX } from 'react'
import type { Task } from './types.ts'
import { imageTime, taskImages } from './taskImages.ts'

export interface TaskScreenshotsProps {
  task: Task
}

/** The task's images as thumbnails, oldest first, each opening full size; nothing when it has none. */
export function TaskScreenshots({ task }: TaskScreenshotsProps): JSX.Element | null {
  const [open, setOpen] = useState<string | null>(null)
  const images = taskImages(task)
  if (images.length === 0) return null
  const name = (i: number) => (images[i].caption === '' ? 'Screenshot ' + (i + 1) : images[i].caption)
  const shown = images.findIndex((image) => image.id === open)
  return (
    <section className="task-images" aria-label="Screenshots">
      <h3>Screenshots</h3>
      <ul>
        {images.map((image, i) => (
          <li key={image.id}>
            <button type="button" className="task-image" aria-label={'Show full size: ' + name(i)} onClick={() => setOpen(image.id)}>
              <img src={image.data} alt="" />
            </button>
            {image.caption !== '' && <p>{image.caption}</p>}
            <p className="task-image-time">{imageTime(image.at)}</p>
          </li>
        ))}
      </ul>
      {shown >= 0 && (
        <div className="image-full" role="dialog" aria-label={name(shown)}
          onKeyDown={(event) => { if (event.key === 'Escape') { event.stopPropagation(); setOpen(null) } }}>
          <img src={images[shown].data} alt={name(shown)} />
          {images[shown].caption !== '' && <p>{images[shown].caption}</p>}
          <button type="button" aria-label="Close the image" autoFocus onClick={() => setOpen(null)}>Close</button>
        </div>
      )}
    </section>
  )
}
```
