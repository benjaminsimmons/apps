import { describe, expect, it } from 'vitest'
import { block, buildCss, readStyles } from './styles-helpers.ts'

const source = readStyles('styles-planner.css')
const built = () => buildCss('@import "tailwindcss";\n' + source)

describe('styles-planner.css', () => {
  it('layer', () => {
    const lines = source.trim().split('\n')
    expect(lines[0]).toBe('@layer components {')
    expect(lines[lines.length - 1]).toBe('}')
    expect(source).not.toMatch(/@import|@layer base|@config|@plugin/)
  })
  it('one-selector', () => {
    expect(source, 'selectors joined with a comma').not.toMatch(/,\s*\n\s*[.\w][^{}\n]*\{/)
    expect(source, 'selectors joined with a comma').not.toMatch(/^\s*[^@\s][^{}\n]*,[^{}\n]*\{/m)
  })
  it('utilities-only', async () => {
    await expect(built()).resolves.toContain('.task')
    expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(/)
    expect(source, 'a selector like .detail.lg\\:sticky matches nothing').not.toMatch(/\.[\w-]+\\:/)
  })
  it('detail', async () => {
    const at = source.indexOf('\n  .detail {')
    const rule = at < 0 ? '' : source.slice(at, source.indexOf('}', at))
    for (const u of ['fixed', 'inset-0', 'z-50', 'md:w-[min(48rem,calc(100vw-2rem))]', 'md:mx-auto']) expect(rule, u).toContain(u)
    expect(rule).not.toContain('lg:sticky')
    expect(rule).not.toContain('translate')
    const css = await built()
    expect(block(css, '.detail-top')).toMatch(/position: sticky/)
    expect(block(css, '.detail-form > *')).toMatch(/max-width: 100%/)
    expect(css).not.toContain('.detail-resizer')
    expect(css).not.toContain('.detail.expanded')
    expect(css).not.toContain('.planner-body:has(> .detail)')
  })
  it('notes', async () => {
    const css = await built()
    expect(block(css, '.notes-box')).toMatch(/field-sizing: content/)
    expect(block(css, '.notes-box')).toMatch(/max-height: 30rem/)
    expect(block(css, '.notes-full')).toMatch(/position: fixed/)
  })
  it('area-groups', async () => {
    const css = await built()
    expect(block(css, '.sidebar h3')).toMatch(/text-transform: uppercase/)
    expect(block(css, '.sidebar .archive > summary')).toMatch(/cursor: pointer/)
  })
  it('move-buttons-own-column', async () => {
    const css = await built()
    expect(block(css, '.task .reorder')).toMatch(/grid-column-start: 4/)
    expect(block(css, '.task:has(> .reorder)')).toMatch(/grid-template-columns: auto minmax\(0,\s?1fr\) auto auto/)
  })
  it('reorder-height', async () => {
    const css = await built()
    expect(block(css, '.task .reorder .move')).toMatch(/min-height: 0/)
    expect(block(css, '.task .reorder .move-gap')).toMatch(/min-height: 0/)
    expect(block(css, '.task.moved')).not.toMatch(/transition/)
  })
  it('drag', async () => {
    const css = await built()
    expect(block(css, '.task[draggable="true"]')).toMatch(/cursor: grab/)
    expect(block(css, '.task.drop-target')).toMatch(/--color-blue-50/)
    expect(block(css, '.task.drop-target')).toMatch(/outline-width: 2px/)
    expect(block(css, '.sidebar li.drop-target')).toMatch(/outline-width: 2px/)
    expect(block(css, '.steps li.drop-target')).toMatch(/outline-width: 2px/)
    expect(block(css, '.steps li button.move')).toMatch(/min-width/)
  })
  it('refresh-and-totals', async () => {
    const css = await built()
    expect(block(css, '.topbar .refresh')).toMatch(/border-radius/)
    expect(block(css, '.topbar .refresh-note')).toMatch(/font-size/)
    expect(block(css, '.totals')).toMatch(/--color-gray-600/)
  })
  it('task screen rules', async () => {
    const css = await built()
    for (const s of ['.add-task', '.tasks', '.task', '.task .title', '.task .reorder', '.task.done .title', '.completed', '.detail',
      '.detail-head', '.steps ul', '.steps li', '.steps li label', '.todo-items', '.todo-items li', '.todo-items label.done']) {
      expect(css, s).toContain(s + ' {')
    }
  })
  it('title-box', async () => {
    const css = await built()
    expect(block(css, '.title-box')).toMatch(/field-sizing: content/)
    expect(block(css, '.title-box')).toMatch(/resize: none/)
    expect(block(css, '.title-box')).not.toMatch(/max-height/)
  })
  it('repeat-custom', async () => {
    const css = await built()
    expect(block(css, '.repeat-custom')).toMatch(/flex-direction: column/)
    expect(block(css, '.repeat-every')).toMatch(/display: flex/)
    expect(block(css, '.repeat-days')).toMatch(/flex-wrap: wrap/)
  })
  it('areas-rows', async () => {
    const css = await built()
    expect(block(css, '.areas li')).toMatch(/flex-wrap: wrap/)
    expect(block(css, '.areas li button')).toMatch(/min-height: calc\(var\(--spacing\) \* 9\)/)
    expect(block(css, '.area-rename')).toMatch(/display: contents/)
  })
  it('find-and-sort', async () => {
    const css = await built()
    expect(block(css, '.meta .plan-name')).toMatch(/margin-left: auto/)
    expect(block(css, '.select-actions')).toMatch(/position: sticky/)
    expect(block(css, '.pick-row')).toMatch(/display: flex/)
    expect(block(css, '.day-picker .tasks')).toMatch(/overflow-y: auto/)
    for (const name of ['.date-box', '.date-box input', '.running-plan .plan-link', '.running-plan .plan-facts', '.head-buttons', '.planned-tools', '.planned-tools .field', '.task-group h2', '.pick-row label', '.pick-title', '.pick-facts', '.pick-row button', '.select-open', '.select-tools', '.select-actions p', '.select-move', '.select-move select', '.area-rename input']) {
      expect(source, name).toContain('\n  ' + name + ' {')
    }
  })
  it('settings-sections: each Settings section is a card with its heading at the top, and its add forms laid out alike', async () => {
    const css = await built()
    expect(block(css, '.settings-page > section')).toMatch(/border-radius/)
    expect(block(css, '.settings-page > section')).toMatch(/padding/)
    expect(block(css, '.settings-page > section > h2')).toMatch(/margin-top: 0/)
    expect(block(css, '.settings-page > section > form')).toMatch(/flex-direction: column/)
    expect(block(css, '.settings-page > section > section > form')).toMatch(/flex-direction: column/)
    expect(block(css, '.settings-menu ul')).toMatch(/flex-wrap: wrap/)
    expect(block(css, '.running-plan.drop-target'), 'a task dragged onto the menu\'s Focus plan').toMatch(/outline-style/)
  })
  it('grid-cells: a grid edited in place has small controls, and its title box sits beside Open', async () => {
    const css = await built()
    expect(block(css, '.search-grid .grid-title')).toMatch(/display: flex/)
    expect(block(css, '.search-grid td > select')).toMatch(/min-height/)
    expect(block(css, '.search-grid th')).toMatch(/white-space: nowrap/)
  })
  it('grid-page: a page with a grid is full width and the grid scrolls inside itself; Hide menu gives the page the whole width', async () => {
    const css = await built()
    expect(block(css, '.planner-main:has(.search-grid)')).toMatch(/max-width: none/)
    expect(block(css, '.search-grid')).toMatch(/overflow: auto/)
    expect(block(css, '.search-grid thead th')).toMatch(/position: sticky/)
    for (const name of ['.panel-hide', '.panel-show', '.planner.panel-hidden :where(.sidebar)', '.planner.panel-hidden :where(.list-resizer)', '.planner.panel-hidden :where(.planner-body)']) expect(source, name).toContain('\n  ' + name + ' {')
  })
  it('waiting: the Waiting for you page lays out each task with its answers, and a row marks what a task waits for', async () => {
    const css = await built()
    expect(block(css, '.waiting-task')).toMatch(/display: flex/)
    expect(block(css, '.waiting-buttons')).toMatch(/margin-left: auto/)
    expect(block(css, '.task .meta .waiting')).toContain('--color-amber-100')
  })
  it('list-colours: each list colour tints the heading, the top of the tasks and the menu icon', async () => {
    const css = await built()
    for (const c of ['blue', 'green', 'amber', 'red', 'purple', 'teal', 'pink']) {
      expect(block(css, `.task-view[data-colour="${c}"] > h1`), c).toContain(`--color-${c}-700`)
      expect(block(css, `.task-view[data-colour="${c}"] .tasks`), c).toContain(`--color-${c}-500`)
      expect(block(css, `.sidebar a[data-colour="${c}"] > .icon`), c).toContain(`--color-${c}-600`)
    }
  })
  it('sprint-plans: in sprint planning mode each plan is a box, highlighted while a task is over it or the take-off box', async () => {
    // "Have a sprint planning mode"
    const css = await built()
    expect(block(css, '.sprint-plan')).toMatch(/border-radius/)
    expect(block(css, '.sprint-plan.drop-target'), 'a task dragged onto a plan').toMatch(/outline-style/)
    expect(block(css, '.sprint-off')).toMatch(/border-style: dashed/)
    expect(block(css, '.sprint-off.drop-target'), 'a task dragged off its plan').toMatch(/outline-style/)
    expect(block(css, '.sprint-toggle[aria-pressed="true"]')).toMatch(/background-color/)
  })
  it('task-images: screenshots are a row of small thumbnails, and one opens over the whole screen', async () => {
    // "Planner: show Claude's screenshots on a task"
    const css = await built()
    expect(block(css, '.task-images ul')).toMatch(/flex-wrap: wrap/)
    expect(block(css, '.task-image img')).toMatch(/max-height/)
    expect(block(css, '.task-image img')).toMatch(/object-fit: contain/)
    expect(block(css, '.image-full')).toMatch(/position: fixed/)
    expect(block(css, '.image-full img')).toMatch(/object-fit: contain/)
  })
  it('print-search: a printed list leaves out the search box and the Showing line, as it does the filters', async () => {
    // "Filters should be included in the expandable and collapsible list option to save space on screen"
    const css = await built()
    const print = css.slice(css.indexOf('@media print'))
    for (const part of ['list-search', 'filter-note']) expect(print, part).toMatch(new RegExp('\\.' + part + '\\s*\\{\\s*display: none !important'))
  })
})
