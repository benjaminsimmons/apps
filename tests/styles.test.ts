import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { compile } from '@tailwindcss/node'
import { describe, expect, it } from 'vitest'

const srcDir = fileURLToPath(new URL('../src', import.meta.url))
const source = readFileSync(fileURLToPath(new URL('../src/styles.css', import.meta.url)), 'utf8')

// Compiles the stylesheet the way the Vite plugin does; an unknown utility in an @apply throws here.
async function built(): Promise<string> {
  const compiler = await compile(source, { base: srcDir, onDependency: () => undefined })
  return compiler.build(['sr-only'])
}
// The declarations of the first rule whose selector is exactly `selector`.
function block(css: string, selector: string): string {
  const at = css.indexOf(selector + ' {')
  if (at < 0) return ''
  return css.slice(at, css.indexOf('}', at))
}

describe('styles.css', () => {
  it('import', () => {
    expect(source.split('\n')[0].trim()).toBe('@import "tailwindcss";')
    expect(source).toContain('@layer base')
    expect(source).toContain('@layer components')
    expect(source).not.toMatch(/@config|@plugin|tailwind\.config/)
  })
  it('split', () => {
    const lines = source.split('\n')
    expect(lines.slice(1, 3).map((l) => l.trim())).toEqual(['@import "./styles-trip-menu.css";', '@import "./styles-exercise.css";'])
    expect(source).not.toContain('.trip-head')
    expect(source).not.toContain('.today-items')
  })
  it('utilities-only', async () => {
    await expect(built()).resolves.toContain('.topbar')
    expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(/)
  })
  it('every class the screens use is styled', async () => {
    const css = await built()
    for (const selector of ['.icon', '.topbar', '.menu-button', '.search', '.save-state', '.all-apps', '.planner-body', '.sidebar',
      '.menu-open .sidebar', '.backdrop', '.planner-main', '.page', '.subtitle', '.add-task', '.tasks', '.task', '.task .title',
      '.task .meta', '.task .star', '.reorder-toggle', '.task .reorder', '.task .reorder .move', '.task .reorder .move-gap', '.task.moved', '.task.done .title', '.task.selected', '.repeat', '.due.overdue', '.completed', '.detail',
      '.message', '.notice', '.app-cards', '.sr-only', '.sidebar a[aria-current="page"]', '.planner .topbar .brand', '.sidebar ul', '.sidebar a', '.sidebar .name', '.sidebar .count', '.sidebar h2', '.sidebar .more', '.new-list']) {
      expect(css, selector).toContain(selector)
    }
  })
  it('base-page and dark mode', async () => {
    const css = await built()
    expect(source).toContain('color-scheme: light dark')
    expect(css).toContain('prefers-color-scheme: dark')
  })
  it('inline-links', async () => {
    expect(block(await built(), 'p a')).toContain('text-decoration-line: underline')
  })
  it('one selector per rule, no variants in selectors', () => {
    expect(source, 'a selector like .sidebar.md\\:visible matches nothing').not.toMatch(/\.[\w-]+\\:/)
    const apply = (selector: string) => {
      const at = source.indexOf('\n  ' + selector + ' {')
      return at < 0 ? '' : source.slice(at, source.indexOf('}', at))
    }
    for (const u of ['invisible', 'fixed', '-translate-x-full', 'md:visible', 'md:sticky', 'md:translate-x-0', 'md:w-auto']) expect(apply('.sidebar'), u).toContain(u)
    for (const u of ['fixed', 'max-w-md', 'lg:sticky', 'lg:max-w-none', 'lg:shadow-none']) expect(apply('.detail'), u).toContain(u)
  })
  it('stacking and the bar name', async () => {
    const css = await built()
    expect(block(css, '.sidebar')).toMatch(/z-index: 40/)
    expect(block(css, '.backdrop')).toMatch(/z-index: 30/)
    expect(block(css, '.detail')).toMatch(/z-index: 20/)
    expect(css).toContain('.topbar .brand {')
    expect(block(css, '.topbar .brand')).toMatch(/font-weight/)
  })
  it('notice floats at the bottom', async () => {
    const css = await built()
    const rule = block(css, '.notice')
    expect(rule).toMatch(/position: fixed/)
    expect(rule).toMatch(/bottom: calc\(var\(--spacing\) \* 4\)/)
    expect(rule).toMatch(/z-index: 50/)
  })
  it('list options and button variants', async () => {
    const css = await built()
    for (const s of ['.list-tools > summary', '.list-tools[open]', '.list-rename', '.list-rename .grow', '.list-delete', 'button.secondary', 'button.danger']) expect(css, s).toContain(s + ' {')
    expect(block(css, '.list-rename')).toMatch(/display: flex/)
    expect(block(css, '.list-tools')).toMatch(/border-radius/)
    expect(block(css, 'button.danger')).toMatch(/color: var\(--color-red-700\)/)
    expect(block(css, 'button.danger')).toMatch(/background-color: transparent/)
  })
  it('drawer', async () => {
    const css = await built()
    expect(block(css, '.sidebar')).toContain('visibility: hidden')
    expect(block(css, '.sidebar')).toContain('position: fixed')
    expect(block(css, '.menu-open .sidebar')).toContain('visibility: visible')
    expect(css).toContain('48rem')
  })
  it('fixes', async () => {
    const css = await built()
    expect(block(css, '.sidebar')).toMatch(/transition-property: translate, ?visibility/)
    expect(block(css, '.detail-head')).toContain('justify-content: space-between')
    expect(block(css, '.detail-head h2')).toMatch(/margin: (0|calc\(var\(--spacing\) \* 0\))/)
    expect(block(css, '.key-form')).toContain('flex-direction: column')
    expect(block(css, '.key-form')).toMatch(/gap: calc\(var\(--spacing\) \* 2\)/)
    expect(block(css, '.page > footer')).toMatch(/margin-top: calc\(var\(--spacing\) \* 6\)/)
    expect(block(css, 'main:focus')).toMatch(/outline-style: none/)
    expect(source).toMatch(/\.detail \{\n {4}@apply [^;]*md:p-6/)
  })
  it('topbar', async () => {
    const css = await built()
    expect(block(css, '.topbar')).toContain('position: sticky')
    expect(block(css, '.topbar')).toMatch(/top: (0|calc\(var\(--spacing\) \* 0\))/)
  })
  it('body-grid', async () => {
    const css = await built()
    expect(css).toContain('.planner-body:has(> .detail)')
    expect(css).toMatch(/grid-template-columns: var\(--list-width, ?16rem\) minmax\(0, ?1fr\) 22rem/)
    expect(css).toContain('64rem')
  })
  it('list-resizer', async () => {
    const css = await built()
    expect(block(css, '.list-resizer')).toContain('position: absolute')
    expect(block(css, '.list-resizer')).toMatch(/left: var\(--list-width, ?16rem\)/)
    expect(block(css, '.list-resizer')).toContain('cursor: col-resize')
  })
  it('tap-size', async () => {
    const css = await built()
    expect(block(css, 'input[type="checkbox"]')).toMatch(/width: calc\(var\(--spacing\) \* 6\)/)
    expect(block(css, '.task > input[type="checkbox"]')).toMatch(/width: calc\(var\(--spacing\) \* 6\)/)
  })
  it('summary-arrow', async () => {
    const css = await built()
    expect(css).toContain("'▸'")
    expect(css).toContain("'▾'")
    expect(css).toContain('details[open] > summary')
  })
  it('check-rows', async () => {
    const css = await built()
    for (const s of ['.steps li', '.steps li label', '.steps li button', '.todo-items li', '.todo-items label', '.todo-items label.done']) expect(css, s).toContain(s + ' {')
    expect(block(css, '.steps li')).toMatch(/display: flex/)
    expect(block(css, '.todo-items li')).toMatch(/display: flex/)
  })
  it('trip-todos', async () => {
    const css = await built()
    expect(block(css, '.todo-items')).toMatch(/border-radius/)
    expect(block(css, '.todo-items')).toMatch(/--color-white/)
    expect(block(css, '.todo-items li')).toMatch(/border-top-width: 1px/)
    expect(block(css, '.todo-items li button')).toMatch(/background-color: transparent/)
  })
  it('topbar-name', async () => {
    const css = await built()
    expect(block(css, '.planner .topbar:not(:has(.search)) .brand')).toMatch(/display: block/)
    expect(block(css, '.planner .topbar .brand')).toMatch(/display: none/)
  })
  it('edition-banner', async () => {
    const css = await built()
    expect(block(css, '.edition-banner')).toMatch(/--color-amber-100/)
  })
  it('app-version', async () => {
    const css = await built()
    expect(block(css, '.app-version')).toMatch(/--color-gray-500/)
    expect(block(css, '.app-version')).toMatch(/text-align: center/)
  })
  it('reorder-height', async () => {
    const css = await built()
    expect(block(css, '.task .reorder .move, .task .reorder .move-gap')).toMatch(/min-height: 0/)
    expect(block(css, '.task.moved')).not.toMatch(/transition/)
  })
})
