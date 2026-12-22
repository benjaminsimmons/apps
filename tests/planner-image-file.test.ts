import { deflateSync } from 'node:zlib'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import jpeg from 'jpeg-js'
import { decodePng, imageDataUrl, readImageFile } from '../scripts/image_file.ts'
import { IMAGE_LIMIT } from '../src/planner/taskImages.ts'

// "Planner: show Claude's screenshots on a task": the edit tool shrinks a screenshot to fit Claude's copy, or fails.
const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
const crc = (bytes: Buffer) => {
  let c = 0xffffffff
  for (const b of bytes) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
const chunk = (type: string, data: Buffer) => {
  const head = Buffer.alloc(4); head.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data])
  const tail = Buffer.alloc(4); tail.writeUInt32BE(crc(body))
  return Buffer.concat([head, body, tail])
}
const paeth = (a: number, b: number, c: number) => {
  const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c)
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c
}
/** A PNG of `rows` (bytes per pixel `bpp`), each row filtered with the next of the five filters in turn. */
function png(width: number, rows: number[][], colourType: number, bpp: number, extra: Buffer[] = [], interlace = 0): Buffer {
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0); header.writeUInt32BE(rows.length, 4)
  header[8] = 8; header[9] = colourType; header[12] = interlace
  const raw: number[] = []
  rows.forEach((row, y) => {
    const filter = y % 5
    const up = y > 0 ? rows[y - 1] : row.map(() => 0)
    raw.push(filter)
    row.forEach((v, i) => {
      const a = i >= bpp ? row[i - bpp] : 0, b = up[i], c = i >= bpp ? up[i - bpp] : 0
      const pred = [0, a, b, (a + b) >> 1, paeth(a, b, c)][filter]
      raw.push((v - pred) & 0xff)
    })
  })
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', header), ...extra,
    chunk('IDAT', deflateSync(Buffer.from(raw))), chunk('IEND', Buffer.alloc(0))])
}
/** Bytes that do not compress, so a big image is far over the limit. */
function noise(count: number, seed = 7): number[] {
  let s = seed
  return Array.from({ length: count }, () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s & 0xff })
}
const base64Of = (url: string) => Buffer.from(url.slice(url.indexOf(',') + 1), 'base64')

describe('scripts/image_file.ts ("Planner: show Claude\'s screenshots on a task")', () => {
  it('png-colours: grey, palette, RGB and RGBA PNGs decode to the same RGBA pixels, through every row filter', () => {
    const rgba = [[255, 0, 0, 255, 0, 255, 0, 128], [0, 0, 255, 255, 10, 20, 30, 40], [1, 2, 3, 4, 5, 6, 7, 8], [9, 9, 9, 9, 200, 100, 50, 25], [7, 7, 7, 7, 8, 8, 8, 8], [60, 50, 40, 30, 20, 10, 0, 255]]
    expect(decodePng(png(2, rgba, 6, 4))).toEqual({ width: 2, height: 6, data: Uint8Array.from(rgba.flat()) })
    const rgb = rgba.map((r) => [r[0], r[1], r[2], r[4], r[5], r[6]])
    expect(Array.from(decodePng(png(2, rgb, 2, 3)).data)).toEqual(rgba.flatMap((r) => [r[0], r[1], r[2], 255, r[4], r[5], r[6], 255]))
    expect(Array.from(decodePng(png(2, [[10, 200]], 0, 1)).data)).toEqual([10, 10, 10, 255, 200, 200, 200, 255])
    expect(Array.from(decodePng(png(2, [[10, 200, 20, 100]], 4, 2)).data)).toEqual([10, 10, 10, 200, 20, 20, 20, 100])
    const palette = chunk('PLTE', Buffer.from([255, 0, 0, 0, 0, 255])), alpha = chunk('tRNS', Buffer.from([128]))
    expect(Array.from(decodePng(png(2, [[1, 0]], 3, 1, [palette, alpha])).data)).toEqual([0, 0, 255, 255, 255, 0, 0, 128])
  })

  it('small-kept: an image already under 80 KB is kept exactly, as a PNG or a JPEG', () => {
    const small = png(2, [[1, 2, 3, 4, 5, 6]], 2, 3)
    expect(imageDataUrl(small)).toBe('data:image/png;base64,' + small.toString('base64'))
    const photo = Buffer.from(jpeg.encode({ width: 8, height: 8, data: Buffer.from(noise(256)) }, 90).data)
    expect(imageDataUrl(photo)).toBe('data:image/jpeg;base64,' + photo.toString('base64'))
  })

  it('size-limit: a big screenshot is shrunk and recompressed as a JPEG within 80 KB, keeping its shape', () => {
    const rows = Array.from({ length: 900 }, (_, y) => noise(1200 * 3, y + 1))
    const big = png(1200, rows, 2, 3)
    expect(big.length).toBeGreaterThan(IMAGE_LIMIT * 10)
    const url = imageDataUrl(big)
    expect(url.startsWith('data:image/jpeg;base64,')).toBe(true)
    expect(url.length).toBeLessThanOrEqual(IMAGE_LIMIT)
    const out = jpeg.decode(base64Of(url))
    expect(out.width).toBeLessThanOrEqual(1200)
    expect(Math.abs(out.width / out.height - 1200 / 900)).toBeLessThan(0.02)
  }, 60000)

  it('big-jpeg: a big JPEG is shrunk the same way', () => {
    const photo = Buffer.from(jpeg.encode({ width: 1000, height: 800, data: Buffer.from(noise(1000 * 800 * 4)) }, 95).data)
    expect(photo.length).toBeGreaterThan(IMAGE_LIMIT)
    const url = imageDataUrl(photo)
    expect(url.length).toBeLessThanOrEqual(IMAGE_LIMIT)
    expect(url.startsWith('data:image/jpeg;base64,')).toBe(true)
  }, 60000)

  it('cannot-fit: an image that will not shrink to the limit fails, naming the limit', () => {
    const small = png(40, Array.from({ length: 40 }, (_, y) => noise(120, y + 3)), 2, 3)
    expect(() => imageDataUrl(small, 400)).toThrow('the image cannot be shrunk to fit 0.4 KB')
  })

  it('not-image: a file that is not a PNG or JPEG, or an interlaced PNG, is refused', () => {
    expect(() => imageDataUrl(Buffer.from('GIF89a......'))).toThrow('only PNG and JPEG images can be attached')
    expect(() => imageDataUrl(png(400, Array.from({ length: 400 }, (_, y) => noise(1200, y)), 2, 3, [], 1))).toThrow('interlaced PNGs cannot be shrunk: save it again without interlacing')
  })

  it('read-file: a path is read and made a data URL; a missing file names the path', () => {
    const dir = mkdtempSync(join(tmpdir(), 'planner-image-'))
    const small = png(1, [[9, 9, 9]], 2, 3)
    writeFileSync(join(dir, 'after.png'), small)
    expect(readImageFile(join(dir, 'after.png'))).toBe('data:image/png;base64,' + small.toString('base64'))
    expect(() => readImageFile(join(dir, 'gone.png'))).toThrow('no image at ' + join(dir, 'gone.png'))
  })
})
