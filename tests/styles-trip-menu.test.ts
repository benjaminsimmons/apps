import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { compile } from '@tailwindcss/node'
import { describe, expect, it } from 'vitest'

const srcDir = fileURLToPath(new URL('../src', import.meta.url))
const path = fileURLToPath(new URL('../src/styles-trip-menu.css', import.meta.url))
const source = existsSync(path) ? readFileSync(path, 'utf8') : ''

// Compiles this part of the stylesheet with Tailwind on its own; an unknown utility in an @apply throws here.
async function built(): Promise<string> {
  const compiler = await compile('@import "tailwindcss";\n' + source, { base: srcDir, onDependency: () => undefined })
  return compiler.build([])
}
function block(css: string, selector: string): string {
  const at = css.indexOf(selector + ' {')
  if (at < 0) return ''
  return css.slice(at, css.indexOf('}', at))
}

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
  })
})
