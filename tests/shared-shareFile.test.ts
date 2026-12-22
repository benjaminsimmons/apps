// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { shareOrDownload } from '../src/shared/shareFile.ts'

const page = (touch: boolean, nav: Partial<Navigator>) => {
  const clicks: string[] = []
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { clicks.push(this.download) })
  URL.createObjectURL = vi.fn(() => 'blob:x')
  URL.revokeObjectURL = vi.fn()
  const win = { document, navigator: nav as Navigator, matchMedia: (q: string) => ({ matches: touch && q === '(pointer: coarse)' }) } as unknown as Window
  return { win, clicks }
}

describe('shareFile', () => {
  afterEach(() => { vi.restoreAllMocks() })
  it('share: a touch screen that can share files gets the share sheet with the file', async () => {
    const share = vi.fn(async () => undefined)
    const { win, clicks } = page(true, { share, canShare: () => true })
    expect(await shareOrDownload(win, 'a.json', '{}', 'application/json', 'Shopping')).toBe('shared')
    const sent = (share.mock.calls[0] as unknown as [ShareData])[0]
    expect([sent.title, sent.files?.[0].name, sent.files?.[0].type]).toEqual(['Shopping', 'a.json', 'application/json'])
    expect(clicks).toEqual([])
  })
  it('cancel: closing the share sheet downloads nothing', async () => {
    const { win, clicks } = page(true, { share: vi.fn(async () => { throw new DOMException('no', 'AbortError') }), canShare: () => true })
    expect(await shareOrDownload(win, 'a.json', '{}', 'application/json', 'S')).toBe('cancelled')
    expect(clicks).toEqual([])
  })
  it('download: a computer, a browser that cannot share files, or a failed share downloads the file', async () => {
    const share = vi.fn(async () => undefined)
    for (const [touch, nav] of [[false, { share, canShare: () => true }], [true, {}], [true, { share, canShare: () => false }],
      [true, { share: vi.fn(async () => { throw new Error('denied') }), canShare: () => true }]] as [boolean, Partial<Navigator>][]) {
      const { win, clicks } = page(touch, nav)
      expect(await shareOrDownload(win, 'a.json', '{}', 'application/json', 'S')).toBe('downloaded')
      expect(clicks).toEqual(['a.json'])
      vi.restoreAllMocks()
    }
    expect(share).not.toHaveBeenCalled()
  })
})
