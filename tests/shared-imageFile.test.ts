// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest'
import { readImageFile } from '../src/shared/imageFile.ts'
import type { Picture } from '../src/shared/imageFit.ts'

// "Planner: an Add image button in Task details that shrinks the image to fit".
const LIMIT = 80 * 1024
const UNREADABLE = 'Planner cannot open this file as an image: choose a photo, a PNG or a JPEG.'
// The first bytes of a PNG and of a JPEG: small enough to keep as they are.
const smallPng = new Blob([Uint8Array.from([0x89, 0x50, 0x4e, 0x47])], { type: 'image/png' })
const smallJpeg = new Blob([Uint8Array.from([0xff, 0xd8, 0xff])], { type: 'image/jpeg' })
// A PNG whose data URL is far over 80 KB.
const bigPng = new Blob([new Uint8Array(70000)], { type: 'image/png' })
// A stand-in for the browser's drawing: a bigger, better picture gives a longer data URL.
const picture: Picture = { width: 4000, height: 3000, jpeg: (w, h, q) => 'data:image/jpeg;base64,' + 'A'.repeat(Math.round((w * h * q) / 4)) }

describe('imageFile', () => {
  it('keep: a PNG or JPEG that already fits is kept exactly, without opening it', async () => {
    const open = vi.fn(async () => picture)
    expect(await readImageFile(smallPng, LIMIT, open)).toBe('data:image/png;base64,iVBORw==')
    expect(await readImageFile(smallJpeg, LIMIT, open)).toBe('data:image/jpeg;base64,/9j/')
    expect(open).not.toHaveBeenCalled()
  })

  it('shrink: a picture over the limit, or of another type, is opened and made to fit as a JPEG', async () => {
    const open = vi.fn(async () => picture)
    const url = await readImageFile(bigPng, LIMIT, open)
    expect(open).toHaveBeenCalledWith(bigPng)
    expect(url).toBe(picture.jpeg(1024, 768, 0.4))
    expect(url.length).toBeLessThanOrEqual(LIMIT)
    // A small GIF is not kept: Planner shows only PNG and JPEG images.
    const gif = new Blob([Uint8Array.from([0x47, 0x49, 0x46])], { type: 'image/gif' })
    const opened = vi.fn(async () => ({ width: 10, height: 10, jpeg: () => 'data:image/jpeg;base64,AAAA' }))
    expect(await readImageFile(gif, LIMIT, opened)).toBe('data:image/jpeg;base64,AAAA')
    expect(opened).toHaveBeenCalledTimes(1)
    // What fitImage says when nothing fits passes through as it is.
    const huge: Picture = { width: 4000, height: 3000, jpeg: () => 'data:image/jpeg;base64,' + 'A'.repeat(LIMIT) }
    await expect(readImageFile(bigPng, LIMIT, async () => huge)).rejects.toThrow('The image cannot be made small enough to fit 80 KB.')
  })

  it('unreadable: a file the browser cannot open says so in plain words', async () => {
    const open = vi.fn(async (): Promise<Picture> => { throw new Error('decode failed') })
    await expect(readImageFile(bigPng, LIMIT, open)).rejects.toThrow(new Error(UNREADABLE))
  })

  it('default-open: left out, the browser opens it (jsdom cannot, so it says the file cannot be opened)', async () => {
    await expect(readImageFile(bigPng, LIMIT)).rejects.toThrow(new Error(UNREADABLE))
    expect(await readImageFile(smallPng, LIMIT)).toBe('data:image/png;base64,iVBORw==')
  })
})
