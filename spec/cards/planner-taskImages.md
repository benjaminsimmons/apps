# planner taskImages.ts

**File:** `src/planner/taskImages.ts`
**Tests:** `tests/planner-taskImages.test.ts`, `tests/planner-taskImages-remove.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/lists.ts`, `src/shared/dates.ts`

## Purpose
Images on a task, such as Claude's before and after screenshots ("Planner: show Claude's screenshots on a task").
Planner can open only the Drive files it made (drive.file), so an image travels inside the file itself, as a data URL of at most 80 KB.

## Interface
```ts
import type { PlannerData, Task, TaskImage } from './types.ts'

/** The most characters an image's data URL may have: 80 KB. */
export const IMAGE_LIMIT: number
/** The most characters a caption may have. */
export const MAX_CAPTION: number

export function isImageData(data: string): boolean
export function taskImages(task: Task): TaskImage[]
export function addImage(data: PlannerData, taskId: string, image: string, caption: string, now: Date, newId: () => string): PlannerData
export function withoutImage(data: PlannerData, taskId: string, imageId: string, now: Date): PlannerData
export function cleanAttachments(raw: unknown): TaskImage[] | undefined
export function imageTime(at: string): string
```

## Rules
- **limits**: `IMAGE_LIMIT` is `80 * 1024` and `MAX_CAPTION` is `200`.
- **image-data**: `isImageData(data)` is true when `data` matches `/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]*={0,2}$/` and `data.length <= IMAGE_LIMIT`.
- **task-images**: `taskImages(task)` is `task.attachments ?? []`, only those whose `kind` is `'image'`, sorted by `at`, oldest first (a copy; the task is not changed).
- **add-image**: `addImage(data, taskId, image, caption, now, newId)`:
  - When there is no task with that id that is not `deleted`, it returns `data` itself.
  - When `image` does not match the pattern of **image-data**, it throws `new PlannerError('Only PNG and JPEG images can be attached.')` (`PlannerError` from `./lists.ts`).
  - When `image.length > IMAGE_LIMIT`, it throws `new PlannerError('The image is over 80 KB: make it smaller first.')`.
  - The caption is trimmed; over `MAX_CAPTION` characters it throws `new PlannerError('A caption can be at most 200 characters.')`.
  - Otherwise it returns a new data whose task (in the same place in `data.tasks`) has `attachments: [...(task.attachments ?? []), { id: newId(), kind: 'image', data: image, caption, at: now.toISOString() }]` and `updatedAt: now.toISOString()`. Every other task is the same object as before.
- **remove-image** ("Planner: an Add image button in Task details that shrinks the image to fit", round 2): `withoutImage(data, taskId, imageId, now)`:
  - When there is no task with that id that is not `deleted`, or the task has no attachment with that id, it returns `data` itself.
  - Otherwise it returns a new data whose task (in the same place in `data.tasks`) has every attachment but that one, in order, and `updatedAt: now.toISOString()`, so the removal is the newest record and wins when Planner merges the file, its copies and other devices. When none are left the task has no `attachments` key at all. Every other task is the same object as before; `data` is not changed.
- **clean**: `cleanAttachments(raw)` reads a file's `attachments`. When `raw` is not an array it returns `undefined`. It keeps, in order and as they are, the entries that are objects (not null, not arrays) with a string `id` and a string `kind`, where an entry whose kind is `'image'` is kept only when `isImageData(data)` is true, `caption` is a string and `at` is a string that `Date.parse` reads (not `NaN`). Entries of any other kind are kept whatever else they hold, so a later version's attachments survive. When nothing is kept it returns `undefined`.
- **image-time**: `imageTime(at)` is the time in local time as `dayLabel(todayString(d)) + ' ' + d.getFullYear() + ', ' + HH + ':' + MM` where `d = new Date(at)`, hours and minutes two digits each (`dayLabel` and `todayString` from `../shared/dates.ts`). For example `'Fri 5 Mar 2027, 09:07'`.

## Out of scope
Reading or shrinking image files (the edit tool's `scripts/image_file.ts`), showing the images, and asking before one is removed.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH

/** A file's attachments: good images, and other kinds as they are, so a later version's survive; undefined when none are left. */
=======

/** The data with that image taken off the task, its change time now, so the removal wins when files merge; the data itself when there is no such task or image. */
export function withoutImage(data: PlannerData, taskId: string, imageId: string, now: Date): PlannerData {
  const task = data.tasks.find((t) => t.id === taskId && !t.deleted)
  if (task === undefined || !(task.attachments ?? []).some((a) => a.id === imageId)) return data
  const { attachments, ...rest } = task
  const left = (attachments ?? []).filter((a) => a.id !== imageId)
  const updated: Task = { ...rest, ...(left.length > 0 && { attachments: left }), updatedAt: now.toISOString() }
  return { ...data, tasks: data.tasks.map((t) => (t === task ? updated : t)) }
}

/** A file's attachments: good images, and other kinds as they are, so a later version's survive; undefined when none are left. */
>>>>>>> REPLACE
```
