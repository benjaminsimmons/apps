# shared imageFile.ts

**File:** `src/shared/imageFile.ts`
**Tests:** `tests/shared-imageFile.test.ts`
**Depends on:** `src/shared/imageFit.ts`

## Purpose
Turns an image file the person chose (a photo or a screenshot) into a PNG or JPEG data URL under a size limit, in the browser:
kept as it is when it already fits, otherwise opened, drawn smaller on a canvas and saved as a JPEG
("Planner: an Add image button in Task details that shrinks the image to fit"). Nothing leaves the device.

## Interface
```ts
import type { Picture } from './imageFit.ts'

/** Opens an image file in the browser, so it can be drawn smaller; rejects when the browser cannot read it. */
export function openPicture(file: Blob): Promise<Picture>

/** The file as a PNG or JPEG data URL of at most `limit` characters: as it is when it fits, otherwise shrunk and saved as a JPEG. */
export function readImageFile(file: Blob, limit: number, open?: (file: Blob) => Promise<Picture>): Promise<string>
```

## Rules
- **keep**: `readImageFile(file, limit, open)` first reads the file as a data URL with `FileReader`'s `readAsDataURL`, wrapped in a `Promise`. When that data URL starts with `data:image/png;base64,` or `data:image/jpeg;base64,` and its `length` is at most `limit`, it is returned as it is, and `open` is never called.
- **shrink**: otherwise (any other type, or too long), it returns `fitImage(picture, limit)` (from `./imageFit.ts`), where `picture` is `await open(file)`. Errors thrown by `fitImage` pass through unchanged.
- **unreadable**: when `open` rejects, or `FileReader` fails, `readImageFile` rejects with `new Error('Planner cannot open this file as an image: choose a photo, a PNG or a JPEG.')`. Only those errors are replaced: wrap just the `await open(file)` in `try`/`catch`, and call `fitImage` after it, outside the `try`.
- **default-open**: when `open` is left out it is `openPicture`.
- **open-picture**: `openPicture` is an `async` function, so anything it throws becomes a rejection. It calls `createImageBitmap(file)`, which decodes the file and turns a photo the right way up. It resolves with `{ width: bitmap.width, height: bitmap.height, jpeg }`. `jpeg(w, h, quality)` does the following:
  - makes a canvas with `document.createElement('canvas')`, sets its `width` to `w` and `height` to `h`, and gets its `getContext('2d')`; when that is `null` it throws `new Error('This browser cannot shrink images.')`;
  - sets `fillStyle = '#ffffff'` and calls `fillRect(0, 0, w, h)`, so see-through parts come out white;
  - sets `imageSmoothingQuality = 'high'`, calls `drawImage(bitmap, 0, 0, w, h)` and returns `canvas.toDataURL('image/jpeg', quality)`.
  jsdom has no `createImageBitmap` and no canvas, so the browser test (`e2e/planner-add-image.spec.ts`) checks this rule. In jsdom, `openPicture` rejects.

## Out of scope
Which sizes and qualities to try (`imageFit.ts`), the 80 KB limit (the caller passes it), captions, and saving the image on a task.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { fitImage, type Picture } from './imageFit.ts'

const UNREADABLE = 'Planner cannot open this file as an image: choose a photo, a PNG or a JPEG.'

/** Opens an image file in the browser, so it can be drawn smaller; rejects when the browser cannot read it. */
export async function openPicture(file: Blob): Promise<Picture> {
  // Decodes the file and turns a photo the right way up.
  const bitmap = await createImageBitmap(file)
  const jpeg = (w: number, h: number, quality: number): string => {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const context = canvas.getContext('2d')
    if (context === null) throw new Error('This browser cannot shrink images.')
    // See-through parts come out white.
    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, w, h)
    context.imageSmoothingQuality = 'high'
    context.drawImage(bitmap, 0, 0, w, h)
    return canvas.toDataURL('image/jpeg', quality)
  }
  return { width: bitmap.width, height: bitmap.height, jpeg }
}

const dataUrl = (file: Blob): Promise<string> => new Promise((resolve, reject) => {
  const reader = new FileReader()
  reader.onload = () => resolve(String(reader.result))
  reader.onerror = () => reject(new Error(UNREADABLE))
  reader.readAsDataURL(file)
})

/** The file as a PNG or JPEG data URL of at most `limit` characters: as it is when it fits, otherwise shrunk and saved as a JPEG. */
export async function readImageFile(file: Blob, limit: number, open: (file: Blob) => Promise<Picture> = openPicture): Promise<string> {
  let url: string
  try {
    url = await dataUrl(file)
  } catch {
    throw new Error(UNREADABLE)
  }
  if ((url.startsWith('data:image/png;base64,') || url.startsWith('data:image/jpeg;base64,')) && url.length <= limit) return url
  let picture: Picture
  try {
    picture = await open(file)
  } catch {
    throw new Error(UNREADABLE)
  }
  return fitImage(picture, limit)
}
```
