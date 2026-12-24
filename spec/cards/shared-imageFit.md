# shared imageFit.ts

**File:** `src/shared/imageFit.ts`
**Tests:** `tests/shared-imageFit.test.ts`
**Depends on:** none

## Purpose
Makes a picture small enough to fit a size limit: the sizes and JPEG qualities to try, best first, and the first result that fits
("Planner: an Add image button in Task details that shrinks the image to fit"). Pure: the drawing itself is passed in.

## Interface
```ts
/** Draws the picture at `width` by `height` pixels and gives it as a JPEG data URL, at `quality` from 0 to 1. */
export type JpegAt = (width: number, height: number, quality: number) => string

/** A picture that has been opened: its size in pixels, and a way to save it smaller as a JPEG. */
export interface Picture {
  width: number
  height: number
  jpeg: JpegAt
}

/** A size in pixels. */
export interface Size {
  width: number
  height: number
}

/** The widest a shrunk image starts at, in pixels: screenshots are read on a screen. */
export const START_WIDTH: number
/** The narrowest a shrunk image goes, in pixels. */
export const MIN_WIDTH: number
/** The JPEG qualities tried at each size, best first. */
export const QUALITIES: number[]

export function fitSizes(width: number, height: number): Size[]
export function fitImage(picture: Picture, limit: number): string
```

## Rules
- **constants**: `START_WIDTH` is `1600`, `MIN_WIDTH` is `200` and `QUALITIES` is `[0.8, 0.6, 0.4]`.
- **sizes**: `fitSizes(width, height)` is the sizes to try, largest first. The first width is `Math.min(width, START_WIDTH)`, and it is always in the list, even when it is under `MIN_WIDTH`. Each next width is `Math.floor(previous * 0.8)`, and the list stops before the first one under `MIN_WIDTH`. Each size's height is `Math.max(1, Math.round(height * w / width))`, where `w` is that size's width. Examples:
  - `fitSizes(4000, 3000)` gives the widths `1600, 1280, 1024, 819, 655, 524, 419, 335, 268, 214` with the heights `1200, 960, 768, 614, 491, 393, 314, 251, 201, 161`.
  - `fitSizes(250, 1000)` gives `[{ width: 250, height: 1000 }, { width: 200, height: 800 }]`.
  - `fitSizes(150, 100)` gives `[{ width: 150, height: 100 }]`.
  - `fitSizes(1000, 1)` gives the widths `1000, 800, 640, 512, 409, 327, 261, 208`, every height `1`.
- **fit**: `fitImage(picture, limit)` goes through `fitSizes(picture.width, picture.height)` in order and, at each size, through `QUALITIES` in order. It calls `picture.jpeg(size.width, size.height, quality)` once for each pair and returns the first result whose `length` is at most `limit`. Once one fits it calls `jpeg` no more.
- **empty**: before anything else, when `picture.width` or `picture.height` is under `1` or not a finite number, `fitImage` throws `new Error('The image is empty.')` and never calls `jpeg`.
- **too-big**: when no size and quality fits, `fitImage` throws `new Error('The image cannot be made small enough to fit ' + Math.round(limit / 1024) + ' KB.')`. For example, with `limit` `81920` the message is `The image cannot be made small enough to fit 80 KB.`

## Out of scope
Reading files, drawing pixels and the browser's canvas (`imageFile.ts` does those). Keeping an image that already fits (also `imageFile.ts`).

## Exact code
Tested in a scratch copy; the runner applies it.

```
/** Draws the picture at `width` by `height` pixels and gives it as a JPEG data URL, at `quality` from 0 to 1. */
export type JpegAt = (width: number, height: number, quality: number) => string

/** A picture that has been opened: its size in pixels, and a way to save it smaller as a JPEG. */
export interface Picture {
  width: number
  height: number
  jpeg: JpegAt
}

/** A size in pixels. */
export interface Size {
  width: number
  height: number
}

/** The widest a shrunk image starts at, in pixels: screenshots are read on a screen. */
export const START_WIDTH = 1600
/** The narrowest a shrunk image goes, in pixels. */
export const MIN_WIDTH = 200
/** The JPEG qualities tried at each size, best first. */
export const QUALITIES: number[] = [0.8, 0.6, 0.4]

/** The sizes to try, largest first, each a fifth narrower than the one before, keeping the shape. */
export function fitSizes(width: number, height: number): Size[] {
  const at = (w: number): Size => ({ width: w, height: Math.max(1, Math.round((height * w) / width)) })
  let w = Math.min(width, START_WIDTH)
  const sizes = [at(w)]
  for (w = Math.floor(w * 0.8); w >= MIN_WIDTH; w = Math.floor(w * 0.8)) sizes.push(at(w))
  return sizes
}

/** The first JPEG data URL, best size and quality first, whose length is at most `limit`. */
export function fitImage(picture: Picture, limit: number): string {
  const { width, height } = picture
  if (!Number.isFinite(width) || !Number.isFinite(height) || width < 1 || height < 1) throw new Error('The image is empty.')
  for (const size of fitSizes(width, height)) {
    for (const quality of QUALITIES) {
      const url = picture.jpeg(size.width, size.height, quality)
      if (url.length <= limit) return url
    }
  }
  throw new Error('The image cannot be made small enough to fit ' + Math.round(limit / 1024) + ' KB.')
}
```
