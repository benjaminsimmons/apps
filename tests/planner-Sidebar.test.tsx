// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Sidebar, type SidebarProps } from '../src/planner/Sidebar.tsx'
import { sampleData, sampleTask } from './planner-fixtures.ts'
import { addProposal, dismissProposal } from '../src/planner/proposals.ts'
import { setCoding } from '../src/planner/codingSetting.ts'

const data = () => {
  const d = sampleData([
    sampleTask('a', 'shop', { important: true, due: '2027-03-02' }),
    sampleTask('b', 'shop'),
    sampleTask('c', 'tasks', { due: '2027-03-02', done: true }),
  ])
  d.areas = [{ id: 'h', name: 'Home', updatedAt: '2027-01-01T00:00:00.000Z' }]
  d.lists[1] = { ...d.lists[1], areaId: 'h' }
  d.lists.push({ id: 'gone', name: 'Gone', areaId: null, updatedAt: '2027-01-01T00:00:00.000Z', deleted: true })
  return d
}
const props = (extra: Partial<SidebarProps> = {}): SidebarProps => ({ data: data(), today: '2027-03-02', current: 'my-day', onAddList: () => true, ...extra })
const link = (name: string | RegExp) => screen.getByRole('link', { name })

describe('Sidebar', () => {
  it('nav', () => {
    render(<Sidebar {...props()} />)
    expect(screen.getByRole('navigation', { name: 'Planner' }).className).toBe('sidebar')
    expect(screen.getByRole('navigation', { name: 'Planner' }).id).toBe('planner-menu')
  })
  it('waiting: Waiting for you links to its page with how many tasks wait', () => {
    const d = data()
    d.tasks = [...d.tasks, sampleTask('w1', 'tasks', { waiting: 'plan' }), sampleTask('w2', 'tasks', { waiting: 'build' })]
    render(<Sidebar {...props({ data: d, current: 'waiting' })} />)
    const link = screen.getByRole('link', { name: /^Waiting for you/ })
    expect([link.getAttribute('href'), link.getAttribute('aria-current'), link.textContent]).toEqual(['#/planner/waiting', 'page', 'Waiting for you2'])
  })
  it('proposals: Settings counts the proposed changes waiting and opens Settings at them', () => {
    // "Planner: show a notice outside Settings when Claude has proposed a change"
    const now = new Date('2027-01-04T09:00:00.000Z')
    const settings = () => screen.getByRole('link', { name: /^Settings/ })
    const { rerender } = render(<Sidebar {...props()} />)
    expect([settings().getAttribute('href'), settings().textContent]).toEqual(['#/planner/settings', 'Settings'])
    let d = addProposal(data(), { kind: 'setting', setting: 'extras', value: true }, 'Focus plans.', 'p1', now)
    rerender(<Sidebar {...props({ data: d })} />)
    expect([settings().getAttribute('href'), settings().textContent]).toEqual(['#/planner/settings/proposals', 'Settings1 proposed change'])
    expect(settings().querySelector('.count')?.textContent).toBe('1')
    d = addProposal(d, { kind: 'setting', setting: 'moveButtons', value: true }, '', 'p2', now)
    rerender(<Sidebar {...props({ data: d })} />)
    expect(settings().textContent).toBe('Settings2 proposed changes')
    rerender(<Sidebar {...props({ data: dismissProposal(dismissProposal(d, 'p1', now), 'p2', now) })} />)
    expect([settings().getAttribute('href'), settings().textContent]).toEqual(['#/planner/settings', 'Settings'])
  })
  it('hide: Hide menu shows only with onHide, at the top of the menu, and calls it', async () => {
    const onHide = vi.fn()
    const { container, rerender } = render(<Sidebar {...props()} />)
    expect(screen.queryByRole('button', { name: 'Hide menu' })).toBeNull()
    rerender(<Sidebar {...props({ onHide })} />)
    expect(container.querySelector('nav.sidebar')?.firstElementChild?.textContent).toBe('Hide menu')
    await userEvent.click(screen.getByRole('button', { name: 'Hide menu' }))
    expect(onHide).toHaveBeenCalledTimes(1)
  })
  it('link-shape', () => {
    const { container } = render(<Sidebar {...props({ data: { ...data(), settings: { ...data().settings, extras: true } } })} />)
    const icons = (name: string | RegExp) => {
      const a = link(name)
      expect(a.firstElementChild?.tagName.toLowerCase(), String(name)).toBe('svg')
      expect(a.firstElementChild?.getAttribute('aria-hidden')).toBe('true')
      return a.querySelector('span.name')?.textContent
    }
    expect(icons(/^My Day/)).toBe('My Day')
    expect(icons(/^Important/)).toBe('Important')
    expect(icons(/^Planned/)).toBe('Planned')
    expect(icons(/^Shopping/)).toBe('Shopping')
    expect(icons('Focus plans')).toBe('Focus plans')
    expect(icons('Import and export')).toBe('Import and export')
    expect(icons('Settings')).toBe('Settings')
    expect(icons('All apps')).toBe('All apps')
    expect(container.querySelectorAll('nav a').length).toBe(container.querySelectorAll('nav a > svg.icon:first-child').length)
  })
  it('list-items', () => {
    const { container } = render(<Sidebar {...props({ data: { ...data(), settings: { ...data().settings, extras: true } } })} />)
    const lists = Array.from(container.querySelectorAll('nav ul'))
    expect(lists.map((u) => u.className)).toEqual(['views', 'lists', 'lists', 'more'])
    for (const ul of lists) {
      expect(Array.from(ul.children).map((e) => e.tagName.toLowerCase()), ul.className).toEqual(Array.from(ul.children).map(() => 'li'))
      for (const li of Array.from(ul.children)) expect(li.querySelectorAll(':scope > a').length, ul.className).toBe(1)
    }
    expect(container.querySelectorAll('nav li li').length).toBe(0)
  })
  it('colour: a coloured list marks its link with the colour; others have none', () => {
    const d = data()
    d.lists[1] = { ...d.lists[1], colour: 'amber' }
    render(<Sidebar {...props({ data: d })} />)
    expect(link(/^Shopping/).getAttribute('data-colour')).toBe('amber')
    expect(link(/^Tasks/).hasAttribute('data-colour')).toBe(false)
    expect(link(/^My Day/).hasAttribute('data-colour')).toBe(false)
  })
  it('pick', async () => {
    const onPick = vi.fn()
    // Spread through the props type, so this test typechecks before the new prop is built.
    const p = { ...props(), onPick } as SidebarProps
    render(<Sidebar {...p} />)
    link(/^Important/).addEventListener('click', (e) => e.preventDefault())
    await userEvent.click(link(/^Important/))
    expect(onPick).toHaveBeenCalledTimes(1)
    link('Settings').addEventListener('click', (e) => e.preventDefault())
    await userEvent.click(link('Settings'))
    expect(onPick).toHaveBeenCalledTimes(2)
  })
  it('smart-lists', () => {
    render(<Sidebar {...props()} />)
    expect(link(/^My Day/).getAttribute('href')).toBe('#/planner/my-day')
    expect(link(/^My Day/).textContent).toBe('My Day1')
    expect(link(/^Important/).getAttribute('href')).toBe('#/planner/important')
    expect(link(/^Important/).textContent).toBe('Important1')
    expect(link(/^Planned/).getAttribute('href')).toBe('#/planner/planned')
    const d = sampleData()
    render(<Sidebar {...props({ data: d })} />)
    expect(screen.getAllByRole('link', { name: /^Planned/ })[1].textContent).toBe('Planned')
  })
  it('lists', () => {
    const { rerender } = render(<Sidebar {...props()} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Lists' })).toBeTruthy()
    expect(link(/^Shopping/).getAttribute('href')).toBe('#/planner/list/shop')
    expect(link(/^Shopping/).textContent).toBe('Shopping2')
    expect(link(/^Tasks/).textContent).toBe('Tasks')
    expect(screen.queryByRole('link', { name: /Gone/ })).toBeNull()
    const d = data()
    d.settings = { extras: true }
    rerender(<Sidebar {...props({ data: d })} />)
    expect(link(/^Shopping/).textContent).toBe('Shopping2')
    expect(link(/^Shopping/).closest('section.area-group')?.querySelector('h3')?.textContent).toBe('Home')
  })
  it('area-group-order', () => {
    const d = data()
    d.settings = { extras: true }
    d.areas.push({ id: 'w', name: 'Work', rank: 1, updatedAt: '2027-01-01T00:00:00.000Z' })
    d.lists.push({ id: 'job', name: 'Job', areaId: 'w', updatedAt: '2027-01-01T00:00:00.000Z' })
    const { container } = render(<Sidebar {...props({ data: d })} />)
    expect(Array.from(container.querySelectorAll('section.area-group h3')).map((h) => h.textContent)).toEqual(['Work', 'Home'])
  })
  it('area-groups', () => {
    const d = data()
    d.settings = { extras: true }
    d.areas.push({ id: 'arch', name: 'Old projects', archived: true, updatedAt: '2027-01-01T00:00:00.000Z' })
    d.lists.push({ id: 'done', name: 'Last year', areaId: 'arch', updatedAt: '2027-01-01T00:00:00.000Z' })
    const { container } = render(<Sidebar {...props({ data: d })} />)
    const first = container.querySelector('nav ul.lists') as HTMLElement
    expect(Array.from(first.querySelectorAll('.name')).map((n) => n.textContent)).toEqual(['Tasks'])
    expect(screen.getByRole('heading', { level: 3, name: 'Home' })).toBeTruthy()
    const archive = container.querySelector('details.archive') as HTMLDetailsElement
    expect(archive.open).toBe(false)
    expect(archive.querySelector('summary')?.textContent).toBe('Archive')
    expect(archive.querySelector('h3')?.textContent).toBe('Old projects')
    expect(archive.querySelector('a')?.getAttribute('href')).toBe('#/planner/list/done')
    expect(container.querySelectorAll('nav li li').length).toBe(0)
  })
  it('current', () => {
    const { container, rerender } = render(<Sidebar {...props({ current: 'list:shop' })} />)
    expect(container.querySelectorAll('[aria-current]')).toHaveLength(1)
    expect(link(/^Shopping/).getAttribute('aria-current')).toBe('page')
    rerender(<Sidebar {...props({ current: 'settings' })} />)
    expect(link('Settings').getAttribute('aria-current')).toBe('page')
    expect(container.querySelectorAll('[aria-current]')).toHaveLength(1)
  })
  it('new-list', async () => {
    const onAddList = vi.fn(() => true)
    const { rerender } = render(<Sidebar {...props({ onAddList })} />)
    const input = screen.getByLabelText('New list') as HTMLInputElement
    await userEvent.type(input, 'Holiday{Enter}')
    expect(onAddList).toHaveBeenCalledWith('Holiday')
    expect(input.value).toBe('')
    rerender(<Sidebar {...props({ onAddList: () => false })} />)
    await userEvent.type(input, 'Bad')
    await userEvent.click(screen.getByRole('button', { name: 'Add list' }))
    expect(input.value).toBe('Bad')
  })
  it('more-links', () => {
    const { container, rerender } = render(<Sidebar {...props()} />)
    const names = () => Array.from(container.querySelectorAll('ul.more a')).map((a) => [a.textContent, a.getAttribute('href')])
    expect(names()).toEqual([
      ['Import and export', '#/planner/transfer'], ['Summary', '#/planner/summary'], ['Change in bulk', '#/planner/bulk'], ['Settings', '#/planner/settings'],
      ['Guide', '#/planner/guide'], ['How it works', '#/planner/how-it-works'], ['For AI assistants', '#/planner/for-ai'], ['All apps', '#/'],
    ])
    const d = data()
    d.settings = { extras: true }
    rerender(<Sidebar {...props({ data: d })} />)
    expect(names()[0]).toEqual(['Focus plans', '#/planner/focus'])
  })
  it('running-plan', async () => {
    localStorage.clear()
    const at = '2027-03-01T00:00:00.000Z'
    const withPlans = (extras: boolean) => {
      const d = data()
      d.settings = { ...d.settings, extras }
      d.tasks.push(sampleTask('p', 'tasks', { focusId: 'p1', done: true }), sampleTask('q', 'tasks', { focusId: 'p1' }))
      d.plans = [
        { id: 'p1', name: 'Probiotic sprint', goal: '', start: '2027-03-01', end: '2027-03-14', finished: false, updatedAt: at },
        { id: 'p2', name: 'Config sprint', goal: '', start: '2027-03-02', end: '2027-03-03', finished: false, updatedAt: at },
        { id: 'p3', name: 'Next month', goal: '', start: '2027-04-01', end: '2027-04-14', finished: false, updatedAt: at },
      ]
      return d
    }
    const { container, unmount } = render(<Sidebar {...props({ data: withPlans(false) })} />)
    expect(container.querySelector('.running-plan')).toBeNull()
    unmount()
    const onPick = vi.fn()
    const view = render(<Sidebar {...props({ data: withPlans(true), onPick })} />)
    const box = view.container.querySelector('nav > div.running-plan')
    // Second in the menu, after the Sprint planning button ("Have a sprint planning mode").
    expect(view.container.querySelector('nav')?.firstElementChild?.className).toBe('sprint-toggle')
    expect(view.container.querySelector('nav')?.children[1]).toBe(box)
    const a = box?.querySelector('a.plan-link')
    expect(a?.getAttribute('href')).toBe('#/planner/focus')
    expect(a?.querySelector('.name')?.textContent).toBe('Probiotic sprint')
    expect(a?.querySelector('.plan-facts')?.textContent).toBe('12 days left · 1 of 2 tasks done')
    const pick = screen.getByLabelText('Focus plan to show') as HTMLSelectElement
    expect(Array.from(pick.options).map((o) => o.textContent)).toEqual(['Probiotic sprint', 'Config sprint', 'Next month (starts 1 Apr)'])
    await userEvent.selectOptions(pick, 'p2')
    expect(box?.querySelector('.name')?.textContent).toBe('Config sprint')
    expect(box?.querySelector('.plan-facts')?.textContent).toBe('1 day left · 0 of 0 tasks done')
    expect(localStorage.getItem('planner-running-plan')).toBe('p2')
    await userEvent.click(box?.querySelector('a.plan-link') as HTMLElement)
    expect(onPick).toHaveBeenCalled()
    view.unmount()
    render(<Sidebar {...props({ data: withPlans(true) })} />)
    expect(document.querySelector('.running-plan .name')?.textContent).toBe('Config sprint')
    localStorage.clear()
  })
  it('drag-lists', () => {
    const { container, unmount } = render(<Sidebar {...props()} />)
    expect(container.querySelector('li[draggable]')).toBeNull()
    unmount()
    const onOrderLists = vi.fn()
    const view = render(<Sidebar {...props({ onOrderLists })} />)
    const rows = Array.from(view.container.querySelectorAll('ul.lists > li')) as HTMLElement[]
    expect(rows.length).toBeGreaterThan(1)
    expect(rows.every((r) => r.getAttribute('draggable') === 'true')).toBe(true)
    expect(view.container.querySelector('ul.views li[draggable]')).toBeNull()
    fireEvent.dragStart(rows[0])
    fireEvent.dragOver(rows[1])
    expect(rows[1].className).toBe('drop-target')
    fireEvent.drop(rows[1])
    expect(onOrderLists).toHaveBeenCalledWith(['shop', 'tasks'])
  })
  it('drop-task', () => {
    const onDropTask = vi.fn()
    const onOrderLists = vi.fn()
    const { container } = render(<Sidebar {...props({ onDropTask, onOrderLists })} />)
    const rows = Array.from(container.querySelectorAll('ul.lists > li')) as HTMLElement[]
    fireEvent.dragOver(rows[1])
    expect(rows[1].className).toBe('drop-target')
    const getData = (type: string) => (type === 'application/x-planner-task' ? 'a' : '')
    fireEvent.drop(rows[1], { dataTransfer: { getData } })
    expect(onDropTask).toHaveBeenCalledWith('a', 'shop')
    expect(onOrderLists).not.toHaveBeenCalled()
    expect(rows[1].className).toBe('')
  })
  it('drop-plan: a task dropped on the Focus plan box at the top of the menu goes to onDropPlan', () => {
    // "Planner: drag tasks into a Focus plan"
    localStorage.clear()
    const d = data()
    d.settings = { ...d.settings, extras: true }
    d.plans = [{ id: 'p1', name: 'Spring clean', goal: '', start: '2027-03-01', end: '2027-03-14', finished: false, updatedAt: '2027-03-01T00:00:00.000Z' }]
    const onDropPlan = vi.fn()
    const { container } = render(<Sidebar {...props({ data: d, onDropPlan })} />)
    const task = { types: ['application/x-planner-task'], getData: (type: string) => (type === 'application/x-planner-task' ? 'b' : '') }
    const box = container.querySelector('.running-plan') as HTMLElement
    fireEvent.dragOver(box, { dataTransfer: task })
    fireEvent.drop(box, { dataTransfer: task })
    expect(onDropPlan).toHaveBeenCalledWith('b', 'p1')
  })
  it('sprint-mode: with extras on, Sprint planning swaps the lists for the Focus plans and their tasks, and back', async () => {
    // "Have a sprint planning mode"
    localStorage.clear()
    const d = data()
    d.settings = { ...d.settings, extras: true }
    d.tasks[1] = { ...d.tasks[1], focusId: 'p1', title: 'Wash the windows' }
    d.plans = [{ id: 'p1', name: 'Spring clean', goal: '', start: '2027-03-01', end: '2027-03-31', finished: false, updatedAt: '2027-03-01T00:00:00.000Z' }]
    const onDropPlan = vi.fn(); const onLeavePlan = vi.fn()
    render(<Sidebar {...props({ data: d, onDropPlan, onLeavePlan })} />)
    const toggle = screen.getByRole('button', { name: 'Sprint planning' })
    expect(toggle.getAttribute('aria-pressed')).toBe('false')
    await userEvent.click(toggle)
    expect(toggle.getAttribute('aria-pressed')).toBe('true')
    expect(screen.queryByRole('link', { name: /^My Day/ })).toBeNull()
    expect(screen.queryByRole('link', { name: /^Shopping/ })).toBeNull()
    expect(screen.queryByLabelText('New list')).toBeNull()
    expect(screen.getByRole('link', { name: 'Wash the windows' })).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Take "Wash the windows" off Spring clean' }))
    expect(onLeavePlan).toHaveBeenCalledWith('b')
    fireEvent.drop(screen.getByRole('group', { name: /Spring clean/ }), { dataTransfer: { types: ['application/x-planner-task'], getData: () => 'a' } })
    expect(onDropPlan).toHaveBeenCalledWith('a', 'p1')
    expect(screen.getByRole('link', { name: 'Settings' })).toBeTruthy()
    await userEvent.click(toggle)
    expect(screen.getByRole('link', { name: /^My Day/ })).toBeTruthy()
  })
  it('sprint-extras-only: the Sprint planning button shows only with the planning extras on', () => {
    localStorage.setItem('planner-sprint-mode', '1')
    render(<Sidebar {...props()} />)
    expect(screen.queryByRole('button', { name: 'Sprint planning' })).toBeNull()
    expect(screen.getByRole('link', { name: /^My Day/ })).toBeTruthy()
    localStorage.clear()
  })
  it('coding ("Planner: a setting that turns on coding with AI"): the Agents link shows only with Coding with AI on', () => {
    const { unmount } = render(<Sidebar {...props()} />)
    expect(screen.queryByRole('link', { name: /^Agents/ })).toBeNull()
    unmount()
    render(<Sidebar {...props({ data: setCoding(data(), true, new Date('2027-03-02T09:00:00.000Z')) })} />)
    expect(link(/^Agents/).getAttribute('href')).toBe('#/planner/agents')
  })
})
