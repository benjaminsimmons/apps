import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { compile } from '@tailwindcss/node'
import { describe, expect, it } from 'vitest'

const srcDir = fileURLToPath(new URL('../src', import.meta.url))
const path = fileURLToPath(new URL('../src/styles-exercise.css', import.meta.url))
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

describe('styles-exercise.css', () => {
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
  it('exercise', async () => {
    const css = await built()
    for (const s of ['.today-items', '.today-items li', '.today-row', '.today-name', '.today-target', '.today-done', '.caution',
      '.log-form', '.log-form .field', '.log-set', '.log-set legend', '.log-buttons', '.add-plan', '.add-plan .field', '.add-plan .grow',
      '.plan-list', '.plan-list li', '.plan-list a', '.plan-list .count', '.in-use', '.item-form', '.item-form .field', '.plan-week',
      '.plan-weekday', '.plan-weekday h2', '.plan-items', '.plan-items li', '.plan-items .name', '.plan-items .target', '.draft-plan',
      '.draft-plan > summary', '.draft-plan[open]', '.draft-result', '.draft-items', '.draft-items li', '.template-list', '.template-list li',
      '.template-list h2', '.template-facts', '.exercise-form', '.exercise-form .field', '.exercise-list', '.exercise-list li',
      '.exercise-list a', '.exercise-list .count', '.trend', '.trend-axis', '.trend-line', '.trend-dot', '.trend-summary', '.log-list',
      '.log-list li', '.log-day', '.log-sets', '.progress-list', '.progress-list li', '.progress-list h2', '.type-list', '.type-list li',
      '.type-list .name', '.type-list .count', '.type-form', '.type-form .field', '.type-measures', '.type-measures legend']) {
      expect(css, s).toContain(s + ' {')
    }
    expect(block(css, '.plan-items')).toMatch(/border-radius/)
    expect(block(css, '.caution')).toMatch(/--color-amber-50/)
    expect(block(css, '.trend-line')).toMatch(/stroke: currentcolor/i)
    expect(block(css, '.trend')).toMatch(/--color-blue-700/)
    expect(block(css, '.today-name')).toMatch(/overflow-wrap: break-word/)
  })
})
