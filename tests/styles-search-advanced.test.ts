import { describe, expect, it } from 'vitest'
import { block, buildCss, readStyles } from './styles-helpers.ts'

// "Filtering and searching should be combined and available on each list and an easy way to do advanced searching called rather than pressing enter in search box"
describe('styles.css: the Advanced button beside the search box', () => {
  it('search-advanced: a small round button beside the box that never shrinks', async () => {
    const source = readStyles('styles.css')
    expect(source).toContain('.search .advanced-open {')
    expect(source.indexOf('.search .advanced-open {')).toBeGreaterThan(source.indexOf('.search input {'))
    const css = await buildCss(source)
    const rule = block(css, '.search .advanced-open')
    expect(rule).toMatch(/flex-shrink: 0/)
    expect(rule).toMatch(/border-radius/)
    expect(rule).toMatch(/margin-left/)
    expect(rule).toMatch(/min-height/)
  })
})
