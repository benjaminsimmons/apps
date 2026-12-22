// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { TextStore } from '../src/shared/storage.ts'
import type { FetchLike } from '../src/shared/driveStore.ts'
import { parseHash } from '../src/shared/router.ts'
import { DATA_FILE } from '../src/planner/persist.ts'
import { exportJson, parseJson } from '../src/planner/transfer.ts'
import { PlannerApp, type PlannerAppProps } from '../src/planner/PlannerApp.tsx'
import { todayString } from '../src/shared/dates.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'

function memStore(text: string | null): TextStore & { files: Map<string, string> } {
  const files = new Map<string, string>()
  if (text !== null) files.set(DATA_FILE, text)
  return { kind: 'browser', label: 'This browser', files, read: async (n: string) => files.get(n) ?? null, write: async (n: string, t: string) => void files.set(n, t) }
}
const noFetch: FetchLike = async () => { throw new Error('no network in tests') }
const props = (hash: string, extra: Partial<PlannerAppProps> = {}): PlannerAppProps => ({
  store: memStore(exportJson(sampleData([sampleTask('a', 'shop', { title: 'Buy milk' })]))), route: parseHash(hash), appUrl: 'https://example.test/',
  canUseFolder: false, onUseBrowser: vi.fn(), onUseFolder: vi.fn(), onUseDrive: vi.fn(), geminiKey: '', onGeminiKey: vi.fn(), go: vi.fn(), fetchFn: noFetch, ...extra,
})
const loaded = () => waitFor(() => expect(screen.queryByText('Loading your tasks…')).toBeNull())

describe('PlannerApp', () => {
  it('layout', async () => {
    const { container } = render(<PlannerApp {...props('#/planner/my-day')} />)
    expect(container.querySelector('div.planner > header.topbar')).toBeTruthy()
    expect(container.querySelector('div.planner > div.planner-body > nav.sidebar')).toBeTruthy()
    expect(container.querySelector('div.planner > div.planner-body > main#main.planner-main')).toBeTruthy()
    expect(container.querySelector('div.planner > div.planner-body > nav.sidebar + div.list-resizer')).toBeTruthy()
    expect(container.querySelector('.backdrop')).toBeNull()
    await loaded()
  })
  it('hide-menu: Hide menu hides the menu on a computer, is remembered in this browser, and Show menu brings it back', async () => {
    localStorage.removeItem('planner-panel-hidden')
    const first = render(<PlannerApp {...props('#/planner/my-day')} />)
    await loaded()
    await userEvent.click(screen.getByRole('button', { name: 'Hide menu' }))
    expect(first.container.querySelector('div.planner')?.classList.contains('panel-hidden')).toBe(true)
    expect(document.activeElement?.textContent).toBe('Show menu')
    first.unmount()
    const again = render(<PlannerApp {...props('#/planner/my-day')} />)
    await loaded()
    expect(again.container.querySelector('div.planner')?.classList.contains('panel-hidden')).toBe(true)
    await userEvent.click(screen.getByRole('button', { name: 'Show menu' }))
    expect(again.container.querySelector('div.planner')?.classList.contains('panel-hidden')).toBe(false)
    expect([localStorage.getItem('planner-panel-hidden'), document.activeElement?.textContent]).toEqual(['false', 'Hide menu'])
  })
  it('list-width', async () => {
    localStorage.setItem('planner-list-width', '320')
    const { container } = render(<PlannerApp {...props('#/planner/my-day')} />)
    const outer = container.querySelector('div.planner') as HTMLElement
    expect(outer.style.getPropertyValue('--list-width')).toBe('320px')
    fireEvent.keyDown(screen.getByRole('separator', { name: 'Resize the list panel' }), { key: 'ArrowRight' })
    expect(outer.style.getPropertyValue('--list-width')).toBe('336px')
    expect(localStorage.getItem('planner-list-width')).toBe('336')
    localStorage.removeItem('planner-list-width')
    await loaded()
  })
  it('menu-drawer', async () => {
    const { container, rerender } = render(<PlannerApp {...props('#/planner/my-day')} />)
    await loaded()
    const main = (): Element | null => container.querySelector('main#main')
    expect(main()?.getAttribute('tabindex')).toBe('-1')
    expect(main()?.hasAttribute('inert')).toBe(false)
    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }))
    expect(main()?.hasAttribute('inert')).toBe(true)
    document.body.focus()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(container.querySelector('div.planner')?.className).toBe('planner')
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Open menu' }))
    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }))
    fireEvent.click(container.querySelector('.backdrop') as Element)
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Open menu' }))
    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }))
    rerender(<PlannerApp {...props('#/planner/important')} />)
    expect(container.querySelector('div.planner')?.className).toBe('planner')
    expect(main()?.hasAttribute('inert')).toBe(false)
  })
  it('menu', async () => {
    const { container } = render(<PlannerApp {...props('#/planner/my-day')} />)
    await loaded()
    const planner = () => container.querySelector('div.planner')
    expect(planner()?.className).toBe('planner')
    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }))
    expect(planner()?.className).toBe('planner menu-open')
    expect(container.querySelector('div.planner-body > div.backdrop')?.getAttribute('aria-hidden')).toBe('true')
    const important = screen.getByRole('link', { name: /^Important/ })
    important.addEventListener('click', (e) => e.preventDefault())
    await userEvent.click(important)
    expect(planner()?.className).toBe('planner')
    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }))
    await userEvent.keyboard('{Escape}')
    expect(planner()?.className).toBe('planner')
    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }))
    await userEvent.click(container.querySelector('.backdrop') as HTMLElement)
    expect(planner()?.className).toBe('planner')
    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }))
    await userEvent.click(screen.getByRole('button', { name: 'Close menu' }))
    expect(planner()?.className).toBe('planner')
  })
  it('search', async () => {
    const go = vi.fn()
    const { unmount } = render(<PlannerApp {...props('#/planner/my-day', { go })} />)
    await loaded()
    await userEvent.type(screen.getByLabelText('Search tasks'), ' milk {Enter}')
    expect(go).toHaveBeenCalledWith('#/planner/search?q=milk')
    unmount()
    const r = render(<PlannerApp {...props('#/planner/search?q=MILK', { go })} />)
    await loaded()
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Search')
    expect(screen.getByText('Tasks matching "MILK".')).toBeTruthy()
    expect((screen.getByLabelText('Search tasks') as HTMLInputElement).value).toBe('MILK')
    expect(within(screen.getByRole('list', { name: 'Tasks to do' })).getByRole('button', { name: 'Buy milk' })).toBeTruthy()
    expect(screen.queryByLabelText('Add a task')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Buy milk' }))
    expect(go).toHaveBeenLastCalledWith('#/planner/search?q=MILK&task=a')
    r.unmount()
    render(<PlannerApp {...props('#/planner/search?q=nothing', { go })} />)
    await loaded()
    expect(screen.getByText('No tasks match your search.')).toBeTruthy()
  })
  it('search keeps focus', async () => {
    const p = props('#/planner/my-day')
    const { rerender } = render(<PlannerApp {...p} />)
    await loaded()
    const box = screen.getByLabelText('Search tasks')
    await userEvent.type(box, 'milk{Enter}')
    rerender(<PlannerApp {...p} route={parseHash('#/planner/search?q=milk')} />)
    expect(screen.getByLabelText('Search tasks')).toBe(box)
    expect(document.activeElement).toBe(box)
  })
  it('add-repeat', async () => {
    render(<PlannerApp {...props('#/planner/my-day')} />)
    await loaded()
    await userEvent.type(screen.getByLabelText('Add a task'), 'Put the bins out')
    await userEvent.selectOptions(screen.getByLabelText('Repeat'), 'weekly')
    await userEvent.click(screen.getByRole('button', { name: 'Add' }))
    const row = within(screen.getByRole('list', { name: 'Tasks to do' })).getByRole('button', { name: 'Put the bins out' }).closest('li')
    expect(row?.querySelector('.repeat')?.textContent).toBe('Repeats')
  })
  it('loading', async () => {
    render(<PlannerApp {...props('#/planner/my-day')} />)
    expect(document.querySelector('main [role="status"]')?.textContent).toBe('Loading your tasks…')
    await loaded()
  })
  it('pages', async () => {
    const { unmount } = render(<PlannerApp {...props('#/planner/my-day')} />)
    await loaded()
    expect(screen.getByRole('heading', { level: 1, name: 'My Day' })).toBeTruthy()
    await userEvent.type(screen.getByLabelText('Add a task'), 'Walk the dog{Enter}')
    expect(within(screen.getByRole('list', { name: 'Tasks to do' })).getByRole('button', { name: 'Walk the dog' })).toBeTruthy()
    unmount()
    for (const [hash, title] of [['#/planner/list/shop', 'Shopping'], ['#/planner/important', 'Important'], ['#/planner/planned', 'Planned'],
      ['#/planner/settings', 'Settings'], ['#/planner/transfer', 'Import and export'], ['#/planner/summary', 'Summary'], ['#/planner/guide', 'Planner user guide'],
      ['#/planner/how-it-works', 'How Planner works'], ['#/planner/for-ai', 'Planner: notes for AI assistants'], ['#/planner/nonsense', 'My Day']]) {
      const r = render(<PlannerApp {...props(hash)} />)
      await loaded()
      expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(title)
      r.unmount()
    }
  })
  it('list-options', async () => {
    const go = vi.fn()
    render(<PlannerApp {...props('#/planner/list/shop', { go })} />)
    await loaded()
    expect(screen.getByText('List options')).toBeTruthy()
    await userEvent.clear(screen.getByLabelText('List name'))
    await userEvent.type(screen.getByLabelText('List name'), 'Groceries')
    await userEvent.click(screen.getByRole('button', { name: 'Rename' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Groceries' })).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Delete list' }))
    await userEvent.click(screen.getByRole('button', { name: 'Yes, delete this list' }))
    expect(go).toHaveBeenCalledWith('#/planner/my-day')
  })
  it('claude-in-settings', async () => {
    const folder = { ...memStore(exportJson(sampleData())), kind: 'folder' as const, label: 'Folder: tasks' }
    render(<PlannerApp {...props('#/planner/settings', { store: folder })} />)
    await loaded()
    expect(await screen.findByRole('button', { name: 'Let Claude edit' })).toBeTruthy()
    cleanup()
    render(<PlannerApp {...props('#/planner/settings')} />)
    await loaded()
    expect(screen.queryByRole('heading', { level: 2, name: 'Claude\'s own copy' })).toBeNull()
  })
  it('proposals-notice: a waiting proposal is counted beside Settings, whose link opens Settings at the proposals', async () => {
    // "Planner: show a notice outside Settings when Claude has proposed a change"
    const { addProposal } = await import('../src/planner/proposals.ts')
    const data = addProposal(sampleData(), { kind: 'setting', setting: 'extras', value: true }, '', 'p1', new Date('2027-01-04T09:00:00.000Z'))
    const store = memStore(exportJson(data))
    const go = vi.fn()
    render(<PlannerApp {...props('#/planner/my-day', { store, go })} />)
    await loaded()
    const link = await screen.findByRole('link', { name: /^Settings/ })
    expect([link.getAttribute('href'), link.textContent]).toEqual(['#/planner/settings/proposals', 'Settings1 proposed change'])
    cleanup()
    render(<PlannerApp {...props('#/planner/settings/proposals', { store })} />)
    await loaded()
    await waitFor(() => expect(document.activeElement?.id).toBe('proposals-title'))
  })
  it('areas-in-settings', async () => {
    render(<PlannerApp {...props('#/planner/settings')} />)
    await loaded()
    await userEvent.click(screen.getByLabelText('Show areas, priorities and Focus plans'))
    expect(screen.getByRole('heading', { level: 3, name: 'Areas' })).toBeTruthy()
    await userEvent.type(screen.getByLabelText('New area'), 'Home{Enter}')
    expect(screen.getByRole('button', { name: 'Delete area: Home' })).toBeTruthy()
  })
  it('missing-list', async () => {
    render(<PlannerApp {...props('#/planner/list/gone')} />)
    await loaded()
    expect(screen.getByRole('heading', { level: 1, name: 'List not found' })).toBeTruthy()
    expect(screen.getByText('This list no longer exists.')).toBeTruthy()
  })
  it('messages', async () => {
    render(<PlannerApp {...props('#/planner/my-day')} />)
    await loaded()
    await userEvent.click(screen.getByRole('button', { name: 'Add list' }))
    expect(screen.getByRole('alert').textContent).toContain('Give the list a name.')
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
    expect(screen.queryByRole('alert')).toBeNull()
  })
  it('page-change', async () => {
    const r = render(<PlannerApp {...props('#/planner/my-day')} />)
    await loaded()
    await userEvent.click(screen.getByRole('button', { name: 'Add list' }))
    expect(screen.getByRole('alert').textContent).toContain('Give the list a name.')
    r.rerender(<PlannerApp {...props('#/planner/important')} />)
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
  })
  it('first-visit', async () => {
    render(<PlannerApp {...props('#/planner/my-day', { store: memStore(null) })} />)
    await loaded()
    expect(screen.getByText(/New here\? The Guide in the menu shows how Planner works\.$/)).toBeTruthy()
    expect(screen.getByText("Nothing due today. Add a task here, or give a task today's due date. New here? The Guide in the menu shows how Planner works.")).toBeTruthy()
    expect(screen.getByText('Tasks due today.')).toBeTruthy()
  })
  it('my-day-filter', async () => {
    const today = todayString()
    const data = sampleData([
      sampleTask('a', 'shop', { title: 'Due today', due: today }),
      sampleTask('b', 'shop', { title: 'Picked by hand', myDay: today }),
      sampleTask('c', 'tasks', { title: 'Due later', due: '2099-01-01' }),
    ])
    render(<PlannerApp {...props('#/planner/my-day', { store: memStore(exportJson(data)) })} />)
    await loaded()
    const todo = within(screen.getByRole('list', { name: 'Tasks to do' }))
    expect(todo.getAllByRole('button', { name: /^(Due today|Picked by hand|Due later)$/ }).map((b) => b.textContent)).toEqual(['Due today'])
    await userEvent.type(screen.getByLabelText('Add a task'), 'Walk the dog{Enter}')
    expect(todo.getByRole('button', { name: 'Walk the dog' })).toBeTruthy()
  })
  it('layouts', async () => {
    const data = sampleData([sampleTask('a', 'shop', { title: 'Buy milk', due: '2099-01-01', notes: 'Full cream' })])
    data.settings = { extras: false, layouts: [{ id: 'check', name: 'Checklist', fields: ['notes', 'steps'] }] }
    // Older than the real clock the page uses, so each change is the newer copy when it is saved.
    data.lists = data.lists.map((l) => ({ ...l, updatedAt: '2020-01-01T00:00:00.000Z' }))
    data.lists[1] = { ...data.lists[1], layoutId: 'check' }
    const store = memStore(exportJson(data))
    const { unmount } = render(<PlannerApp {...props('#/planner/list/shop?task=a', { store })} />)
    await loaded()
    expect((screen.getByLabelText('Layout') as HTMLSelectElement).value).toBe('check')
    expect(screen.queryByLabelText('Due date')).toBeNull()
    expect((screen.getByLabelText('Task layout') as HTMLSelectElement).value).toBe('check')
    await userEvent.selectOptions(screen.getByLabelText('Task layout'), '')
    await waitFor(() => expect(parseJson(store.files.get(DATA_FILE) ?? '').lists[1].layoutId).toBeNull())
    unmount()
    render(<PlannerApp {...props('#/planner/settings', { store })} />)
    await loaded()
    expect(screen.getByRole('heading', { level: 2, name: 'Task layouts' })).toBeTruthy()
    await userEvent.type(screen.getByLabelText('New layout'), 'Dated work{Enter}')
    await waitFor(() => expect(parseJson(store.files.get(DATA_FILE) ?? '').settings.layouts?.map((l) => l.name)).toEqual(['Checklist', 'Dated work']))
  })
  it('bulk', async () => {
    const OLD = '2020-01-01T00:00:00.000Z'
    const start = sampleData([sampleTask('a', 'shop', { title: 'Buy milk', updatedAt: OLD }), sampleTask('b', 'shop', { title: 'Bread', updatedAt: OLD })])
    start.lists = start.lists.map((l) => ({ ...l, updatedAt: OLD }))
    const store = memStore(exportJson(start))
    const answer = { candidates: [{ content: { parts: [{ text: JSON.stringify([{ kind: 'renameList', list: 'shop', name: 'Groceries' }, { kind: 'deleteTask', task: 'b' }]) }] } }] }
    const fetchFn: FetchLike = async () => ({ ok: true, status: 200, text: async () => '', json: async () => answer })
    render(<PlannerApp {...props('#/planner/bulk', { store, geminiKey: 'k', fetchFn })} />)
    await loaded()
    expect(screen.getByRole('heading', { level: 1, name: 'Change in bulk' })).toBeTruthy()
    await userEvent.type(screen.getByLabelText('What should change?'), 'call it groceries')
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Make these changes' }))
    const saved = () => parseJson(store.files.get(DATA_FILE) ?? '')
    await waitFor(() => expect(saved().lists[1].name).toBe('Groceries'))
    expect(saved().tasks[1].deleted).toBeUndefined()
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(saved().lists[1].name).toBe('Shopping'))
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull()
  })
  it('important-subtitle', async () => {
    render(<PlannerApp {...props('#/planner/important')} />)
    await loaded()
    expect(screen.getByText('Tasks you starred, from every list.')).toBeTruthy()
  })
  it('note-dismiss', async () => {
    const offline: FetchLike = async () => { throw new TypeError('Failed to fetch') }
    render(<PlannerApp {...props('#/planner/list/shop?task=a', { geminiKey: 'k', fetchFn: offline })} />)
    await loaded()
    await userEvent.click(screen.getByRole('button', { name: 'Suggest steps with Gemini' }))
    const note = await screen.findByText(/Could not reach Gemini/)
    expect(note.className).toBe('message')
    await userEvent.click(within(note).getByRole('button', { name: 'Dismiss' }))
    expect(screen.queryByText(/Could not reach Gemini/)).toBeNull()
  })
  it('open-task', async () => {
    const go = vi.fn()
    const { unmount } = render(<PlannerApp {...props('#/planner/list/shop', { go })} />)
    await loaded()
    await userEvent.click(screen.getByRole('button', { name: 'Buy milk' }))
    expect(go).toHaveBeenCalledWith('#/planner/list/shop?task=a')
    unmount()
    render(<PlannerApp {...props('#/planner/list/shop?task=a', { go })} />)
    await loaded()
    expect(screen.getByRole('heading', { level: 2, name: 'Task details' })).toBeTruthy()
    expect((screen.getByLabelText('Title') as HTMLInputElement).value).toBe('Buy milk')
    await userEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(go).toHaveBeenLastCalledWith('#/planner/list/shop')
  })
  it('downloads', async () => {
    const blobs: Blob[] = []
    Object.assign(URL, { createObjectURL: (b: Blob) => { blobs.push(b); return 'blob:x' }, revokeObjectURL: () => undefined })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined)
    render(<PlannerApp {...props('#/planner/transfer')} />)
    await loaded()
    await userEvent.click(screen.getByRole('button', { name: 'Download backup' }))
    expect(blobs[0].type).toBe('application/json')
    expect(JSON.parse(await blobs[0].text()).tasks[0].title).toBe('Buy milk')
    await userEvent.click(screen.getByRole('button', { name: 'Download spreadsheet (CSV)' }))
    expect(blobs[1].type).toBe('text/csv')
    click.mockRestore()
  })
  it('suggest', async () => {
    const { unmount } = render(<PlannerApp {...props('#/planner/list/shop?task=a')} />)
    await loaded()
    expect(screen.queryByRole('button', { name: 'Suggest steps with Gemini' })).toBeNull()
    unmount()
    const fetchFn: FetchLike = async () => ({
      ok: true, status: 200, text: async () => '', json: async () => ({ candidates: [{ content: { parts: [{ text: '1. Check fridge\n2. Go to shop' }] } }] }),
    })
    render(<PlannerApp {...props('#/planner/list/shop?task=a', { geminiKey: 'test-key', fetchFn })} />)
    await loaded()
    await userEvent.click(screen.getByRole('button', { name: 'Suggest steps with Gemini' }))
    await waitFor(() => expect(screen.getByLabelText('Check fridge')).toBeTruthy())
    expect(screen.getByLabelText('Go to shop')).toBeTruthy()
  })
  it('suggest-whole-list', async () => {
    const bodies: string[] = []
    const fetchFn: FetchLike = async (_url, init) => {
      bodies.push(String(init?.body ?? ''))
      return { ok: true, status: 200, text: async () => '', json: async () => ({ candidates: [{ content: { parts: [{ text: '1. Check fridge' }] } }] }) }
    }
    const store = memStore(exportJson(sampleData([sampleTask('a', 'shop', { title: 'Buy milk' }), sampleTask('b', 'shop', { title: 'Buy bread' })])))
    render(<PlannerApp {...props('#/planner/list/shop?task=a', { geminiKey: 'test-key', fetchFn, store })} />)
    await loaded()
    await userEvent.click(screen.getByRole('button', { name: 'Suggest steps with Gemini' }))
    await waitFor(() => expect(bodies).toHaveLength(1))
    expect(bodies[0]).toContain('List: Shopping')
    expect(bodies[0]).not.toContain('Other tasks in this list')
    await userEvent.click(screen.getByLabelText('Use the whole list'))
    await userEvent.click(screen.getByRole('button', { name: 'Suggest steps with Gemini' }))
    await waitFor(() => expect(bodies).toHaveLength(2))
    expect(bodies[1]).toContain('Other tasks in this list:')
    expect(bodies[1]).toContain('- Buy bread')
  })
  it('suggest errors', async () => {
    const keys: string[] = []
    let calls = 0
    const fetchFn: FetchLike = async (_url, init) => {
      keys.push(String((init?.headers as Record<string, string> | undefined)?.['x-goog-api-key'] ?? ''))
      calls += 1
      return calls === 1
        ? { ok: false, status: 400, text: async () => '', json: async () => ({}) }
        : { ok: true, status: 200, text: async () => '', json: async () => ({ candidates: [{ content: { parts: [{ text: '1. Check fridge' }] } }] }) }
    }
    const { container } = render(<PlannerApp {...props('#/planner/list/shop?task=a', { geminiKey: ' test-key ', fetchFn })} />)
    await loaded()
    await userEvent.click(screen.getByRole('button', { name: 'Suggest steps with Gemini' }))
    const bad = 'Gemini did not accept your key. Check it in Settings.'
    await waitFor(() => expect(screen.getByText(bad)).toBeTruthy())
    // messages-in-panel: with a task open the message is inside the panel, beside the steps, not behind it in main.
    expect(container.querySelector('aside.detail')?.textContent).toContain(bad)
    expect(container.querySelector('main')?.textContent).not.toContain(bad)
    await userEvent.click(screen.getByRole('button', { name: 'Suggest steps with Gemini' }))
    await waitFor(() => expect(screen.getByLabelText('Check fridge')).toBeTruthy())
    expect(screen.queryByText(bad)).toBeNull()
    expect(keys).toEqual(['test-key', 'test-key'])
  })
  it('list-move', async () => {
    // Older than the real clock the page uses, so the move is the newer copy when it is saved.
    const OLD = '2020-01-01T00:00:00.000Z'
    const start = sampleData([sampleTask('a', 'shop', { title: 'Buy milk', updatedAt: OLD }), sampleTask('b', 'shop', { title: 'Buy eggs', updatedAt: OLD })])
    const store = memStore(exportJson({ ...start, settings: { ...start.settings, moveButtons: true } }))
    render(<PlannerApp {...props('#/planner/list/shop', { store })} />)
    await loaded()
    expect(screen.queryByRole('button', { name: 'Reorder' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Move up: Buy eggs' }))
    const rows = within(screen.getByRole('list', { name: 'Tasks to do' })).getAllByRole('listitem')
    expect(rows.map((r) => r.querySelector('.title')?.textContent)).toEqual(['Buy eggs', 'Buy milk'])
    await waitFor(() => expect(parseJson(store.files.get(DATA_FILE) ?? '').tasks.map((t) => t.rank)).toEqual([2, 1]))
    cleanup()
    render(<PlannerApp {...props('#/planner/my-day', { store })} />)
    await loaded()
    expect(screen.queryAllByRole('button', { name: /^Move/ })).toHaveLength(0)
  })
  it('move-buttons-setting', async () => {
    const store = memStore(exportJson(sampleData([sampleTask('a', 'shop', { title: 'Buy milk', steps: [
      { id: 's1', title: 'Find bag', done: false }, { id: 's2', title: 'Walk', done: false }] }), sampleTask('b', 'shop', { title: 'Buy eggs' })])))
    render(<PlannerApp {...props('#/planner/list/shop?task=a', { store })} />)
    await loaded()
    expect(screen.queryAllByRole('button', { name: /^Move (up|down)/ })).toHaveLength(0)
    cleanup()
    render(<PlannerApp {...props('#/planner/settings', { store })} />)
    await loaded()
    const box = screen.getByLabelText('Show move up and down buttons') as HTMLInputElement
    expect(box.checked).toBe(false)
    await userEvent.click(box)
    await waitFor(() => expect(parseJson(store.files.get(DATA_FILE) ?? '').settings.moveButtons).toBe(true))
    cleanup()
    render(<PlannerApp {...props('#/planner/list/shop?task=a', { store })} />)
    await loaded()
    expect(screen.getByRole('button', { name: 'Move up: Buy eggs' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Move down: Find bag' })).toBeTruthy()
  })
  it('areas-sprint', async () => {
    const d = sampleData([sampleTask('a', 'shop', { title: 'Buy milk' })])
    d.settings = { extras: true }
    d.lists = d.lists.map((l) => ({ ...l, updatedAt: '2020-01-01T00:00:00.000Z' }))
    d.areas = [{ id: 'h', name: 'Home', updatedAt: '2020-01-01T00:00:00.000Z' }, { id: 'w', name: 'Work', updatedAt: '2020-01-01T00:00:00.000Z' }]
    const store = memStore(exportJson(d))
    render(<PlannerApp {...props('#/planner/list/shop', { store })} />)
    await loaded()
    await userEvent.selectOptions(screen.getByLabelText('Move to area'), 'w')
    await waitFor(() => expect(parseJson(store.files.get(DATA_FILE) ?? '').lists.find((l) => l.id === 'shop')?.areaId).toBe('w'))
    cleanup()
    render(<PlannerApp {...props('#/planner/settings', { store })} />)
    await loaded()
    const box = screen.getByLabelText('Area name: Home')
    await userEvent.clear(box)
    await userEvent.type(box, 'House')
    await userEvent.click(screen.getByRole('button', { name: 'Rename area: Home' }))
    await waitFor(() => expect(parseJson(store.files.get(DATA_FILE) ?? '').areas.find((a) => a.id === 'h')?.name).toBe('House'))
    expect(screen.queryByRole('button', { name: 'Move down: House' })).toBeNull()
  })
  it('plan-dates', async () => {
    const d = sampleData()
    d.settings = { extras: true }
    d.plans = [{ id: 'p1', name: 'Spring clean', goal: '', start: '2027-03-01', end: '2027-03-03', finished: false, updatedAt: '2020-01-01T00:00:00.000Z' }]
    const store = memStore(exportJson(d))
    render(<PlannerApp {...props('#/planner/focus', { store })} />)
    await loaded()
    const end = screen.getByLabelText('New end')
    await userEvent.clear(end)
    await userEvent.type(end, '2027-03-21')
    await userEvent.click(screen.getByRole('button', { name: 'Save dates: Spring clean' }))
    await waitFor(() => expect(parseJson(store.files.get(DATA_FILE) ?? '').plans[0].end).toBe('2027-03-21'))
  })
  it('list-drag', async () => {
    const OLD = '2020-01-01T00:00:00.000Z'
    const store = memStore(exportJson(sampleData([sampleTask('a', 'shop', { title: 'Buy milk', updatedAt: OLD }),
      sampleTask('b', 'shop', { title: 'Buy eggs', updatedAt: OLD }), sampleTask('c', 'shop', { title: 'Buy bread', updatedAt: OLD })])))
    render(<PlannerApp {...props('#/planner/list/shop', { store })} />)
    await loaded()
    const rows = within(screen.getByRole('list', { name: 'Tasks to do' })).getAllByRole('listitem')
    fireEvent.dragStart(rows[0])
    fireEvent.dragOver(rows[2])
    fireEvent.drop(rows[2])
    const after = within(screen.getByRole('list', { name: 'Tasks to do' })).getAllByRole('listitem')
    expect(after.map((r) => r.querySelector('.title')?.textContent)).toEqual(['Buy eggs', 'Buy bread', 'Buy milk'])
    await waitFor(() => expect(parseJson(store.files.get(DATA_FILE) ?? '').tasks.map((t) => t.rank)).toEqual([3, 1, 2]))
  })
  it('menu-list-drag', async () => {
    const old = sampleData()
    old.lists = old.lists.map((l) => ({ ...l, updatedAt: '2020-01-01T00:00:00.000Z' }))
    const store = memStore(exportJson(old))
    const { container } = render(<PlannerApp {...props('#/planner/my-day', { store })} />)
    await loaded()
    const rows = Array.from(container.querySelectorAll('nav.sidebar ul.lists > li')) as HTMLElement[]
    expect(rows.map((r) => r.querySelector('.name')?.textContent)).toEqual(['Tasks', 'Shopping'])
    fireEvent.dragStart(rows[1])
    fireEvent.dragOver(rows[0])
    fireEvent.drop(rows[0])
    const after = Array.from(container.querySelectorAll('nav.sidebar ul.lists > li'))
    expect(after.map((r) => r.querySelector('.name')?.textContent)).toEqual(['Shopping', 'Tasks'])
    await waitFor(() => expect(parseJson(store.files.get(DATA_FILE) ?? '').lists.map((l) => [l.id, l.rank])).toEqual([['tasks', 2], ['shop', 1]]))
  })
  it('drop-task', async () => {
    const OLD = '2020-01-01T00:00:00.000Z'
    const store = memStore(exportJson(sampleData([sampleTask('a', 'shop', { title: 'Buy milk', updatedAt: OLD })])))
    const { container } = render(<PlannerApp {...props('#/planner/list/shop', { store })} />)
    await loaded()
    const row = within(screen.getByRole('list', { name: 'Tasks to do' })).getAllByRole('listitem')[0]
    const types: Record<string, string> = {}
    const dataTransfer = { setData: (t: string, v: string) => { types[t] = v }, getData: (t: string) => types[t] ?? '', effectAllowed: '' }
    fireEvent.dragStart(row, { dataTransfer })
    const target = container.querySelector('nav.sidebar ul.lists > li a[href="#/planner/list/tasks"]')?.closest('li') as HTMLElement
    fireEvent.dragOver(target, { dataTransfer })
    fireEvent.drop(target, { dataTransfer })
    await waitFor(() => expect(parseJson(store.files.get(DATA_FILE) ?? '').tasks[0].listId).toBe('tasks'))
  })
  it('pop-up-details', async () => {
    const store = memStore(exportJson(sampleData([sampleTask('a', 'shop', { title: 'Buy milk' })])))
    const { container } = render(<PlannerApp {...props('#/planner/list/shop?task=a', { store })} />)
    await loaded()
    expect(screen.queryByRole('separator', { name: 'Resize the details panel' })).toBeNull()
    expect(screen.queryByRole('button', { name: /^(Expand|Shrink)$/ })).toBeNull()
    expect(container.querySelector('aside.detail')?.getAttribute('role')).toBe('dialog')
    expect((container.firstElementChild as HTMLElement).style.getPropertyValue('--detail-width')).toBe('')
  })
  const two = () => {
    const d = sampleData([
      sampleTask('a', 'shop', { title: 'Milk', rank: 1, due: todayString(new Date()) }), sampleTask('b', 'shop', { title: 'Bread', rank: 2, due: '2020-01-02', focusId: 'p' }),
      sampleTask('c', 'tasks', { title: 'Call Ann', rank: 1 }),
    ].map((t) => ({ ...t, updatedAt: '2020-01-01T00:00:00.000Z' })))
    d.settings = { ...d.settings, extras: true }
    d.lists = d.lists.map((l) => ({ ...l, updatedAt: '2020-01-01T00:00:00.000Z' }))
    d.plans = [{ id: 'p', name: 'Pantry', goal: '', start: '2020-01-01', end: '2020-01-09', finished: false, updatedAt: '2020-01-01T00:00:00.000Z' }]
    return memStore(exportJson(d))
  }
  const titles = (container: HTMLElement) => Array.from(container.querySelectorAll('.tasks .title')).map((e) => e.textContent)
  const saved = (store: ReturnType<typeof memStore>) => parseJson(store.files.get(DATA_FILE) ?? '')
  it('list-sort', async () => {
    const store = two()
    const { container } = render(<PlannerApp {...props('#/planner/list/shop', { store })} />)
    await loaded()
    expect([titles(container), container.querySelector('li.task')?.getAttribute('draggable')]).toEqual([['Milk', 'Bread'], 'true'])
    expect(container.querySelector('.plan-name')?.textContent).toBe('Pantry')
    await userEvent.selectOptions(screen.getByLabelText('Sort by'), 'due')
    expect([titles(container), container.querySelector('li.task')?.getAttribute('draggable')]).toEqual([['Bread', 'Milk'], null])
    await waitFor(() => expect(saved(store).lists[1].sort).toBe('due'))
    await userEvent.selectOptions(screen.getByLabelText('Sort by'), '')
    expect(titles(container)).toEqual(['Milk', 'Bread'])
  })
  it('planned-page', async () => {
    localStorage.removeItem('planner-planned')
    const { container } = render(<PlannerApp {...props('#/planner/planned', { store: two() })} />)
    await loaded()
    expect(titles(container)).toEqual(['Bread', 'Milk'])
    await userEvent.selectOptions(screen.getByLabelText('Group by'), 'plan')
    expect(Array.from(container.querySelectorAll('.task-group h2')).map((e) => e.textContent)).toEqual(['Pantry', 'No Focus plan'])
    await userEvent.selectOptions(screen.getByLabelText('Show'), 'overdue')
    expect(titles(container)).toEqual(['Bread'])
    localStorage.removeItem('planner-planned')
  })
  it('select-tasks', async () => {
    const go = vi.fn()
    const store = two()
    const { unmount } = render(<PlannerApp {...props('#/planner/list/shop', { store, go })} />)
    await loaded()
    await userEvent.click(screen.getByRole('button', { name: 'Select tasks' }))
    expect(go).toHaveBeenCalledWith('#/planner/list/shop?select=1')
    unmount()
    render(<PlannerApp {...props('#/planner/list/shop?select=1', { store, go })} />)
    await loaded()
    await userEvent.click(screen.getByRole('button', { name: 'Select all' }))
    await userEvent.selectOptions(screen.getByLabelText('Move to'), 'tasks')
    await userEvent.click(screen.getByRole('button', { name: 'Move' }))
    expect(go).toHaveBeenLastCalledWith('#/planner/list/shop')
    await waitFor(() => expect(saved(store).tasks.map((t) => t.listId)).toEqual(['tasks', 'tasks', 'tasks']))
  })
  it('my-day-picker', async () => {
    const { container } = render(<PlannerApp {...props('#/planner/my-day', { store: two() })} />)
    await loaded()
    expect(titles(container)).toEqual(['Milk'])
    await userEvent.click(screen.getByRole('button', { name: 'Add tasks from your lists' }))
    await userEvent.click(screen.getByRole('button', { name: 'Add to My Day: Call Ann' }))
    expect(titles(container)).toEqual(['Milk', 'Call Ann'])
  })
})
