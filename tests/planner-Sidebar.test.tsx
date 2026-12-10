// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Sidebar, type SidebarProps } from '../src/planner/Sidebar.tsx'
import { sampleData, sampleTask } from './planner-fixtures.ts'

const data = () => {
  const d = sampleData([
    sampleTask('a', 'shop', { myDay: '2027-03-02', important: true, due: '2027-03-05' }),
    sampleTask('b', 'shop'),
    sampleTask('c', 'tasks', { myDay: '2027-03-02', done: true }),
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
    expect(lists.map((u) => u.className)).toEqual(['views', 'lists', 'more'])
    for (const ul of lists) {
      expect(Array.from(ul.children).map((e) => e.tagName.toLowerCase()), ul.className).toEqual(Array.from(ul.children).map(() => 'li'))
      for (const li of Array.from(ul.children)) expect(li.querySelectorAll(':scope > a').length, ul.className).toBe(1)
    }
    expect(container.querySelectorAll('nav li li').length).toBe(0)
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
    expect(link(/^Shopping/).textContent).toBe('ShoppingHome2')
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
      ['Import and export', '#/planner/transfer'], ['Summary', '#/planner/summary'], ['Settings', '#/planner/settings'],
      ['Guide', '#/planner/guide'], ['How it works', '#/planner/how-it-works'], ['For AI assistants', '#/planner/for-ai'], ['All apps', '#/'],
    ])
    const d = data()
    d.settings = { extras: true }
    rerender(<Sidebar {...props({ data: d })} />)
    expect(names()[0]).toEqual(['Focus plans', '#/planner/focus'])
  })
})
