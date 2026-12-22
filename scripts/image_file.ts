/**
 * Turns a screenshot on disk into an image Planner can show on a task ("Planner: show Claude's screenshots on a task").
 *
 * Planner can open only the Drive files it made itself (drive.file), so a screenshot travels inside Claude's copy
 * as a data URL of at most 80 KB. A PNG or JPEG already that small is kept exactly; a bigger one is decoded here,
 * shrunk and saved again as a JPEG, smaller and plainer each try, until it fits. If it never fits, it fails.
 * Pure JavaScript, so the bundled edit tool runs on plain Node anywhere.
 */
import { existsSync, readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import jpeg from 'jpeg-js'
import { IMAGE_LIMIT } from '../src/planner/taskImages.ts'

export interface Pixels { width: number; height: number; data: Uint8Array }

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
const isPng = (b: Uint8Array) => PNG_SIGNATURE.every((v, i) => b[i] === v)
const isJpeg = (b: Uint8Array) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff
const CHANNELS: Record<number, number> = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }

const paeth = (a: number, b: number, c: number) => {
  const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c)
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c
}

/** An 8-bit, non-interlaced PNG's pixels as RGBA. */
export function decodePng(bytes: Uint8Array): Pixels {
  const view = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let width = 0, height = 0, depth = 0, colour = 0, interlace = 0
  let palette: Buffer = Buffer.alloc(0), alpha: Buffer = Buffer.alloc(0)
  const idat: Buffer[] = []
  for (let at = 8; at + 8 <= view.length;) {
    const length = view.readUInt32BE(at), type = view.toString('latin1', at + 4, at + 8), body = view.subarray(at + 8, at + 8 + length)
    if (type === 'IHDR') { width = body.readUInt32BE(0); height = body.readUInt32BE(4); depth = body[8]; colour = body[9]; interlace = body[12] }
    else if (type === 'PLTE') palette = body
    else if (type === 'tRNS') alpha = body
    else if (type === 'IDAT') idat.push(body)
    else if (type === 'IEND') break
    at += 12 + length
  }
  if (interlace !== 0) throw new Error('interlaced PNGs cannot be shrunk: save it again without interlacing')
  const channels = CHANNELS[colour]
  if (depth !== 8 || channels === undefined) throw new Error('only 8-bit PNGs can be shrunk: save it again as an 8-bit PNG or a JPEG')
  const raw = inflateSync(Buffer.concat(idat))
  const stride = width * channels
  const rows = new Uint8Array(stride * height)
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)], from = y * (stride + 1) + 1, out = y * stride
    for (let i = 0; i < stride; i++) {
      const a = i >= channels ? rows[out + i - channels] : 0, b = y > 0 ? rows[out - stride + i] : 0, c = i >= channels && y > 0 ? rows[out - stride + i - channels] : 0
      const pred = filter === 1 ? a : filter === 2 ? b : filter === 3 ? (a + b) >> 1 : filter === 4 ? paeth(a, b, c) : 0
      rows[out + i] = (raw[from + i] + pred) & 0xff
    }
  }
  const data = new Uint8Array(width * height * 4)
  for (let p = 0; p < width * height; p++) {
    const s = p * channels, d = p * 4
    if (colour === 3) {
      const k = rows[s]
      data.set([palette[k * 3], palette[k * 3 + 1], palette[k * 3 + 2], k < alpha.length ? alpha[k] : 255], d)
    } else if (colour === 0 || colour === 4) {
      data.set([rows[s], rows[s], rows[s], colour === 4 ? rows[s + 1] : 255], d)
    } else {
      data.set([rows[s], rows[s + 1], rows[s + 2], colour === 6 ? rows[s + 3] : 255], d)
    }
  }
  return { width, height, data }
}

/** The pixels scaled to `width` by `height`, each new pixel the average of the old ones it covers, on white where they were see-through. */
function shrink(from: Pixels, width: number, height: number): Pixels {
  const data = new Uint8Array(width * height * 4)
  for (let y = 0; y < height; y++) {
    const y0 = Math.floor(y * from.height / height), y1 = Math.max(y0 + 1, Math.floor((y + 1) * from.height / height))
    for (let x = 0; x < width; x++) {
      const x0 = Math.floor(x * from.width / width), x1 = Math.max(x0 + 1, Math.floor((x + 1) * from.width / width))
      const sum = [0, 0, 0]
      for (let sy = y0; sy < y1; sy++) for (let sx = x0; sx < x1; sx++) {
        const s = (sy * from.width + sx) * 4, a = from.data[s + 3] / 255
        for (let c = 0; c < 3; c++) sum[c] += from.data[s + c] * a + 255 * (1 - a)
      }
      const n = (y1 - y0) * (x1 - x0), d = (y * width + x) * 4
      data.set([sum[0] / n, sum[1] / n, sum[2] / n, 255], d)
    }
  }
  return { width, height, data }
}

const kb = (bytes: number) => String(Math.round(bytes / 1024 * 10) / 10)
const dataUrl = (type: string, bytes: Uint8Array) => 'data:' + type + ';base64,' + Buffer.from(bytes).toString('base64')

/** The image as a data URL of at most `limit` characters: kept as it is when it fits, otherwise shrunk and saved as a JPEG. */
export function imageDataUrl(bytes: Uint8Array, limit: number = IMAGE_LIMIT): string {
  const png = isPng(bytes)
  if (!png && !isJpeg(bytes)) throw new Error('only PNG and JPEG images can be attached')
  const kept = dataUrl(png ? 'image/png' : 'image/jpeg', bytes)
  if (kept.length <= limit) return kept
  const pixels = png ? decodePng(bytes) : jpeg.decode(bytes, { useTArray: true, formatAsRGBA: true, maxMemoryUsageInMB: 1024 })
  // Screenshots are read on a screen: start no wider than 1600 pixels, and go no smaller than 200.
  for (let width = Math.min(pixels.width, 1600); width >= 200 || width === pixels.width; width = Math.floor(width * 0.8)) {
    const height = Math.max(1, Math.round(pixels.height * width / pixels.width))
    const scaled = width === pixels.width ? pixels : shrink(pixels, width, height)
    for (const quality of [80, 60, 40]) {
      const url = dataUrl('image/jpeg', jpeg.encode({ width, height, data: scaled.data }, quality).data)
      if (url.length <= limit) return url
    }
    if (width < 200) break
  }
  throw new Error('the image cannot be shrunk to fit ' + kb(limit) + ' KB')
}

/** The image file at `path` as a data URL Planner can show; fails when there is none. */
export function readImageFile(path: string, limit: number = IMAGE_LIMIT): string {
  if (!existsSync(path)) throw new Error('no image at ' + path)
  return imageDataUrl(readFileSync(path), limit)
}
