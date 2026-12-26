import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { buildCss, readStyles } from './styles-helpers.ts'

const source = readStyles('styles-retirement.css')

describe('styles-retirement.css', () => {
  it('layer: one components layer, with no colours of its own', async () => {
    expect(source.trim().split('\n')[0]).toBe('@layer components {')
    expect(source).not.toMatch(/@import|@layer base|@reference|#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(/)
    await expect(buildCss('@import "tailwindcss";\n' + source)).resolves.toContain('.retirement-answer {')
  })
  it('used: every retirement class on the screens has a rule', () => {
    const screens = readdirSync('src/retirement').filter((f) => f.endsWith('.tsx')).map((f) => readFileSync('src/retirement/' + f, 'utf8')).join('\n')
    for (const [, name] of screens.matchAll(/className="(retirement-[\w-]+)"/g)) expect(source, name).toContain('.' + name)
  })
})
