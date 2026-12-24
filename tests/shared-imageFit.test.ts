import { describe, expect, it, vi } from 'vitest'
import { fitImage, fitSizes, MIN_WIDTH, QUALITIES, START_WIDTH, type Picture } from '../src/shared/imageFit.ts'

// "Planner: an Add image button in Task details that shrinks the image to fit".
const LIMIT = 80 * 1024
const PREFIX = 'data:image/jpeg;base64,'
// A stand-in for the browser's drawing: a bigger, better picture gives a longer data URL.
const fake = (width: number, height: number, divisor = 4) => {
  const jpeg = vi.fn((w: number, h: number, q: number) => PREFIX + 'A'.repeat(Math.round((w * h * q) / divisor)))
  const picture: Picture = { width, height, jpeg }
  return { picture, jpeg }
}

describe('imageFit', () => {
  it('constants: start at 1600 pixels wide, go no narrower than 200, and try qualities 0.8, 0.6 and 0.4', () => {
    expect(START_WIDTH).toBe(1600)
    expect(MIN_WIDTH).toBe(200)
    expect(QUALITIES).toEqual([0.8, 0.6, 0.4])
  })

  it('sizes: from at most 1600 wide, each a fifth narrower, down to 200, keeping the shape', () => {
    const sizes = fitSizes(4000, 3000)
    expect(sizes.map((s) => s.width)).toEqual([1600, 1280, 1024, 819, 655, 524, 419, 335, 268, 214])
    expect(sizes.map((s) => s.height)).toEqual([1200, 960, 768, 614, 491, 393, 314, 251, 201, 161])
    expect(fitSizes(250, 1000)).toEqual([{ width: 250, height: 1000 }, { width: 200, height: 800 }])
    // A picture already narrower than 200 is still tried at its own size.
    expect(fitSizes(150, 100)).toEqual([{ width: 150, height: 100 }])
    // A height never goes under 1 pixel.
    const thin = fitSizes(1000, 1)
    expect(thin.map((s) => s.width)).toEqual([1000, 800, 640, 512, 409, 327, 261, 208])
    expect(thin.every((s) => s.height === 1)).toBe(true)
  })

  it('fit: tries each size at each quality, best first, and stops at the first that fits', () => {
    const { picture, jpeg } = fake(4000, 3000)
    const url = fitImage(picture, LIMIT)
    expect(jpeg.mock.calls).toEqual([
      [1600, 1200, 0.8], [1600, 1200, 0.6], [1600, 1200, 0.4],
      [1280, 960, 0.8], [1280, 960, 0.6], [1280, 960, 0.4],
      [1024, 768, 0.8], [1024, 768, 0.6], [1024, 768, 0.4],
    ])
    expect(url).toBe(PREFIX + 'A'.repeat(78643))
    expect(url.length).toBeLessThanOrEqual(LIMIT)
    // A small picture that fits at once is drawn just once.
    const small = fake(300, 200)
    expect(fitImage(small.picture, LIMIT)).toBe(PREFIX + 'A'.repeat(12000))
    expect(small.jpeg).toHaveBeenCalledTimes(1)
  })

  it('empty: a picture with no pixels fails before anything is drawn', () => {
    for (const [width, height] of [[0, 100], [100, 0], [Number.NaN, 100], [100, Number.POSITIVE_INFINITY]]) {
      const { picture, jpeg } = fake(width, height)
      expect(() => fitImage(picture, LIMIT)).toThrow(new Error('The image is empty.'))
      expect(jpeg).not.toHaveBeenCalled()
    }
  })

  it('too-big: when nothing fits, it says the limit in KB', () => {
    const jpeg = vi.fn(() => PREFIX + 'A'.repeat(LIMIT))
    expect(() => fitImage({ width: 4000, height: 3000, jpeg }, LIMIT)).toThrow(new Error('The image cannot be made small enough to fit 80 KB.'))
    expect(jpeg).toHaveBeenCalledTimes(30)
    expect(() => fitImage({ width: 10, height: 10, jpeg }, 10 * 1024)).toThrow(new Error('The image cannot be made small enough to fit 10 KB.'))
  })
})
