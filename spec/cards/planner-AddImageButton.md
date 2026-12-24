# planner AddImageButton.tsx

**File:** `src/planner/AddImageButton.tsx`
**Tests:** `tests/planner-AddImageButton.test.tsx`
**Depends on:** `src/planner/taskImages.ts`, `src/shared/imageFile.ts`

## Purpose
The "Add image" control in Task details. It picks a photo or a screenshot (the camera roll on a phone, a file on a computer), makes it fit 80 KB, shows it with a box for an optional caption, and adds it to the task
("Planner: an Add image button in Task details that shrinks the image to fit").

## Interface
```tsx
import type { JSX } from 'react'

export interface AddImageButtonProps {
  /** Adds the image (a PNG or JPEG data URL of at most 80 KB) with its caption to the task; false when it could not be added, and the page says why. */
  onAdd: (image: string, caption: string) => boolean
  /** Reads a chosen file as a data URL under 80 KB; left out, `readImageFile(file, IMAGE_LIMIT)`. Tests pass a stand-in. */
  read?: (file: Blob) => Promise<string>
}

/** The Add image file box, and the chosen image with its caption box until it is added or cancelled. */
export function AddImageButton({ onAdd, read }: AddImageButtonProps): JSX.Element
```

## Rules
- **pick**: it renders `<div className="add-image">`, which holds `<label htmlFor="add-image-file">Add image</label>` and `<input id="add-image-file" type="file" accept="image/*" />`. The input has no `capture` attribute and no `multiple`, so a phone offers its photos as well as its camera. Nothing else shows until a file is chosen.
- **reading**: when the input's `onChange` has a file (`event.target.files?.[0]`), it sets `event.target.value = ''` (so the same file can be chosen again) and drops any earlier image, form or alert. Then it calls the reader with the file. While the reader runs, the input is `disabled` and the div shows `<p role="status">Making the image fit…</p>`. A change with no file does nothing.
- **default-read**: the reader is `read` when it is given, otherwise `(file) => readImageFile(file, IMAGE_LIMIT)` (`readImageFile` from `../shared/imageFile.ts`, `IMAGE_LIMIT` from `./taskImages.ts`).
- **read-failed**: when the reader rejects, the status goes, the input is enabled again, and the div shows `<p role="alert">` holding the error's `message` (or `String(error)` when it is not an `Error`). The alert stays until another file is chosen.
- **caption-form**: when the reader resolves with a data URL, the status goes, the input is enabled again, and after it the div shows `<form className="add-image-form" aria-label="New image">`, which holds, in order:
  - `<div className="task-image"><img src={image} alt="The chosen image" /></div>`;
  - `<label htmlFor="add-image-caption">Caption (optional)</label>`;
  - `<input id="add-image-caption" type="text" autoFocus />`, kept in state, with no `maxLength` and no `required` (`addImage` checks the length, and the page shows its message);
  - `<button type="submit">Add to task</button>`;
  - `<button type="button" className="secondary">Cancel</button>`.
- **add**: submitting the form (the button, or Enter in the caption box) calls `event.preventDefault()`, then `onAdd(image, caption)` with the caption as typed. When that returns true, the form goes and the caption is set back to `''`. When it returns false, the form stays as it is, caption included.
- **cancel**: `Cancel` removes the form and sets the caption back to `''`, without calling `onAdd`.
- **escape**: a `keydown` of `Escape` anywhere in the form calls `event.stopPropagation()` and does what `Cancel` does, so Task details behind it stays open. Use React's `onKeyDown` on the `<form>`; never `addEventListener`.

## Shape
```tsx
<div className="add-image">
  <label htmlFor="add-image-file">Add image</label>
  <input id="add-image-file" type="file" accept="image/*" disabled={reading} onChange={choose} />
  {reading && <p role="status">Making the image fit…</p>}
  {failed !== '' && <p role="alert">{failed}</p>}
  {image !== null && (
    <form className="add-image-form" aria-label="New image" onSubmit={add} onKeyDown={escape}>
      <div className="task-image"><img src={image} alt="The chosen image" /></div>
      <label htmlFor="add-image-caption">Caption (optional)</label>
      <input id="add-image-caption" type="text" value={caption} onChange={(e) => setCaption(e.target.value)} autoFocus />
      <button type="submit">Add to task</button>
      <button type="button" className="secondary" onClick={cancel}>Cancel</button>
    </form>
  )}
</div>
```

## Out of scope
Shrinking (`../shared/imageFile.ts`), checking the image and caption and saving them (`addImage` through `onAdd`), showing the task's images (`TaskScreenshots.tsx`), removing images, and new styles (the preview reuses `.task-image`).

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { useState, type ChangeEvent, type FormEvent, type JSX, type KeyboardEvent } from 'react'
import { IMAGE_LIMIT } from './taskImages.ts'
import { readImageFile } from '../shared/imageFile.ts'

export interface AddImageButtonProps {
  /** Adds the image (a PNG or JPEG data URL of at most 80 KB) with its caption to the task; false when it could not be added, and the page says why. */
  onAdd: (image: string, caption: string) => boolean
  /** Reads a chosen file as a data URL under 80 KB; left out, `readImageFile(file, IMAGE_LIMIT)`. Tests pass a stand-in. */
  read?: (file: Blob) => Promise<string>
}

/** The Add image file box, and the chosen image with its caption box until it is added or cancelled. */
export function AddImageButton({ onAdd, read }: AddImageButtonProps): JSX.Element {
  const [reading, setReading] = useState(false)
  const [failed, setFailed] = useState('')
  const [image, setImage] = useState<string | null>(null)
  const [caption, setCaption] = useState('')

  const choose = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    // So the same file can be chosen again.
    event.target.value = ''
    setImage(null)
    setCaption('')
    setFailed('')
    setReading(true)
    const reader = read ?? ((f: Blob) => readImageFile(f, IMAGE_LIMIT))
    reader(file).then(
      (url) => { setReading(false); setImage(url) },
      (error: unknown) => { setReading(false); setFailed(error instanceof Error ? error.message : String(error)) },
    )
  }

  const cancel = () => {
    setImage(null)
    setCaption('')
  }

  const add = (event: FormEvent) => {
    event.preventDefault()
    if (image !== null && onAdd(image, caption)) cancel()
  }

  const escape = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return
    // Task details behind it stays open.
    event.stopPropagation()
    cancel()
  }

  return (
    <div className="add-image">
      <label htmlFor="add-image-file">Add image</label>
      <input id="add-image-file" type="file" accept="image/*" disabled={reading} onChange={choose} />
      {reading && <p role="status">Making the image fit…</p>}
      {failed !== '' && <p role="alert">{failed}</p>}
      {image !== null && (
        <form className="add-image-form" aria-label="New image" onSubmit={add} onKeyDown={escape}>
          <div className="task-image"><img src={image} alt="The chosen image" /></div>
          <label htmlFor="add-image-caption">Caption (optional)</label>
          <input id="add-image-caption" type="text" value={caption} onChange={(e) => setCaption(e.target.value)} autoFocus />
          <button type="submit">Add to task</button>
          <button type="button" className="secondary" onClick={cancel}>Cancel</button>
        </form>
      )}
    </div>
  )
}
```
