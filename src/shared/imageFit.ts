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
