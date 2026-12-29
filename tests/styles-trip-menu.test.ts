import { describe, expect, it } from 'vitest'
import { block, buildCss, readStyles } from './styles-helpers.ts'

const source = readStyles('styles-trip-menu.css')
const built = () => buildCss('@import "tailwindcss";\n' + source)

describe('styles-trip-menu.css', () => {
  it('layer', () => {
    const lines = source.trim().split('\n')
    expect(lines[0]).toBe('@layer components {')
    expect(lines[lines.length - 1]).toBe('}')
    expect(source).not.toMatch(/@import|@layer base|@config|@plugin/)
  })
  it('utilities-only', async () => {
    await expect(built()).resolves.toContain('{')
    expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(/)
    expect(source, 'a selector like .x.md\\:block matches nothing').not.toMatch(/\.[\w-]+\\:/)
  })
  it('trip', async () => {
    const css = await built()
    for (const s of ['.trip-head', '.trip-head h1', '.trip-head button', '.countdown', '.dates', '.still-to-book', '.itinerary', '.day', '.day h2',
      '.bookings', '.bookings li', 'button.booking', 'button.booking[aria-current="true"]', '.booking .time', '.booking .title', '.booking .ref',
      '.to-book', '.todos', '.add-todo', '.add-todo .grow', '.trip-form', '.email-paste', '.email-paste > summary', '.email-paste[open]',
      '.check', '.check label', '.choices', '.confirm', '.confirm p']) expect(css, s).toContain(s + ' {')
    expect(block(css, '.still-to-book')).toMatch(/--color-amber-50/)
    expect(block(css, '.countdown')).toMatch(/border-radius/)
    expect(block(css, 'button.booking')).toMatch(/width: 100%/)
    expect(block(css, '.booking .title')).toMatch(/overflow-wrap: break-word/)
    expect(block(css, '.booking .title')).not.toMatch(/text-overflow/)
    expect(block(css, 'button.booking')).toMatch(/flex-wrap: wrap/)
    expect(block(css, '.booking-more'), 'on a phone the reference goes under the title').toMatch(/flex-basis: 100%/)
    expect(block(css, '.trip-head button')).toMatch(/width: 100%/)
  })
  it('menu', async () => {
    const css = await built()
    for (const s of ['.ingredient-form', '.ingredient-form .field', '.ingredients', '.ingredients li', '.ingredients .name', '.facts',
      '.add-meal', '.add-meal .field', '.add-meal .grow', '.meal-list', '.meal-list li', '.meal-list a', '.meal-list .count',
      '.pick-list', '.pick-list li', '.pick-list label', '.picked-count', '.week-plan', '.plan-day', '.plan-day.late', '.day-label',
      '.meal-name', '.use-by', '.late-note', '.moves', '.moves button', '.shop', '.shopping-items', '.shopping-items li',
      '.shopping-items .name', '.amount', '.for', '.speak', '.speak .field', '.speak textarea', '.hint', '.left-over', '.unmatched',
      '.unmatched ul', '.unmatched li', '.unmatched label', '.date-items', '.date-items li', '.date-items label', '.date-items input']) {
      expect(css, s).toContain(s + ' {')
    }
    expect(block(css, '.plan-day')).toMatch(/display: grid/)
    expect(block(css, '.plan-day.late')).toMatch(/--color-amber-50/)
    expect(block(css, '.moves button')).toMatch(/min-height/)
    expect(block(css, '.meal-name')).toMatch(/overflow-wrap: break-word/)
    expect(block(css, '.week-plan')).toMatch(/border-radius/)
    expect(block(css, '.ingredients .name'), 'on a phone the name takes the whole row').toMatch(/flex-basis: 100%/)
    expect(block(css, '.ingredients .name'), 'words are never broken in the middle').not.toMatch(/overflow-wrap: break-word|word-break: break-all/)
  })
  it('menu-favourites', async () => {
    const css = await built()
    for (const s of ['.meal-list .fav', '.fav-mark']) expect(css, s).toContain(s + ' {')
    expect(block(css, '.meal-list li'), 'the star sits beside the link').toMatch(/display: flex/)
    expect(block(css, '.meal-list .fav'), 'at least 44 pixels wide').toMatch(/min-width/)
    expect(block(css, '.fav-mark')).toMatch(/--color-amber-50/)
  })
  it('menu-shops', async () => {
    const css = await built()
    for (const s of ['.shop-list', '.shop-list li', '.shop-list .name', '.shop-rename', '.shop-add']) expect(css, s).toContain(s + ' {')
    expect(block(css, '.shop-list li'), 'the name and its buttons sit in a row that wraps').toMatch(/flex-wrap: wrap/)
    expect(block(css, '.shop-list li'), 'at least 44 pixels tall').toMatch(/min-height/)
  })
  it('menu-receipt', async () => {
    const css = await built()
    for (const s of ['.receipt-rows', '.receipt-rows li', '.receipt-read textarea']) expect(css, s).toContain(s + ' {')
    expect(block(css, '.receipt-rows li'), 'the name and its choices sit in a row that wraps').toMatch(/flex-wrap: wrap/)
    expect(block(css, '.receipt-read textarea'), 'the receipt box takes the full width').toMatch(/width: 100%/)
  })
  it('menu-fill-week', async () => {
    const css = await built()
    for (const s of ['.fill-week', '.week-mix']) expect(css, s).toContain(s + ' {')
    expect(block(css, '.fill-week'), 'the button and its hint sit in a row that wraps').toMatch(/flex-wrap: wrap/)
  })
  it('menu-panel', async () => {
    const css = await built()
    // Not '.nav-hidden .sidebar': that would also match the whole sheet's '.sidebar {' checks.
    for (const s of ['.nav-hide', '.nav-show', '.nav-hidden #menu-nav', '.nav-hidden > div', '.nav-hidden #main']) expect(css, s).toContain(s + ' {')
    expect(block(css, '.nav-hide'), 'never shown on a phone, where the menu is a drawer').toMatch(/display: none/)
    expect(block(css, '.nav-show')).toMatch(/display: none/)
    expect(css).toMatch(/@media \(width >= 48rem\)[^@]*\.nav-hidden #menu-nav \{[^}]*display: none/)
    expect(css).toMatch(/\.nav-hidden > div \{[^}]*grid-template-columns: minmax\(0, ?1fr\)/)
    expect(css).toMatch(/\.nav-hidden #main \{[^}]*max-width: none/)
  })
})
