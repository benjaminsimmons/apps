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
