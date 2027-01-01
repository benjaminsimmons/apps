// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { BUILDER } from '../src/builder/builder.tsx'
import { rememberSprint } from '../src/builder/sprints.ts'
import { BuilderMenu } from '../src/builder/BuilderMenu.tsx'
import { PartsContext } from '../src/planner/appParts.ts'
import type { SidebarProps } from '../src/planner/Sidebar.tsx'
import { sampleData, sampleTask } from './planner-fixtures.ts'
import { onTestTask } from './planner-work-fixtures.ts'

const at = '2027-01-01T00:00:00.000Z'
const data = () => {
  const d = sampleData([sampleTask('a', 'shop', {}), sampleTask('b', 'shop'), sampleTask('w', 'tasks', { waiting: 'plan' })])
  d.areas = [{ id: 'h', name: 'Home', updatedAt: at }, { id: 'dev', name: 'Apps', updatedAt: at }]
  d.lists[1] = { ...d.lists[1], areaId: 'h' }
  d.lists.push({ id: 'code', name: 'Code', areaId: 'dev', updatedAt: at })
  return d
}
const props = (extra: Partial<SidebarProps> = {}): SidebarProps => ({ data: data(), today: '2027-03-02', current: 'waiting', onAddList: () => true, ...extra })
const inBuilder = (extra: Partial<SidebarProps> = {}) => <PartsContext.Provider value={BUILDER}><BuilderMenu {...props(extra)} /></PartsContext.Provider>

describe('BuilderMenu', () => {
  it('links: its own pages, the shared ones, Planner and All apps, all but those two staying in App Builder', () => {
    const d = data()
    d.settings = { ...d.settings, extras: true }
    render(inBuilder({ data: d }))
    const menu = screen.getByRole('navigation', { name: 'App Builder' })
    const pages = within(menu).getAllByRole('link').filter((a) => a.closest('.views, .more') !== null).map((a) => a.getAttribute('href'))
    expect(pages).toEqual(['#/builder/waiting', '#/builder/sprints', '#/builder/agents', '#/builder/settings', '#/builder/guide', '#/builder/how-it-works', '#/planner/my-day', '#/'])
    expect(within(menu).getByRole('link', { name: /^Code/ }).getAttribute('href')).toBe('#/builder/list/code')
  })
  it('waiting: counts the work that waits and the tasks with the field set', () => {
    const d = data()
    d.tasks.push(onTestTask({ id: 'x' }))   // one task already has the field set
    render(inBuilder({ data: d }))
    expect(screen.getByRole('link', { name: /^Waiting for you/ }).textContent).toBe('Waiting for you2')
  })
  it('lists: only the lists of the development areas show; every list shows until an area is chosen, and none when none is ticked', () => {
    const d = data()
    d.settings = { ...d.settings, extras: true }
    const names = () => Array.from(document.querySelectorAll('ul.lists .name')).map((n) => n.textContent)
    const { rerender } = render(inBuilder({ data: d }))
    expect(names()).toEqual(['Tasks', 'Shopping', 'Code'])
    rerender(inBuilder({ data: { ...d, settings: { ...d.settings, devAreas: ['dev'] } } }))
    expect(names()).toEqual(['Code'])
    expect(screen.getByLabelText('New list')).toBeTruthy()
    rerender(inBuilder({ data: { ...d, settings: { ...d.settings, devAreas: [] } } }))
    expect(names()).toEqual([])
    expect(screen.getByText(/^No development area is ticked in/)).toBeTruthy()
    expect(screen.queryByLabelText('New list')).toBeNull()
  })
  it('sprint: one box shows the current sprint, never a Focus plan; a task dropped on it joins the sprint', () => {
    localStorage.clear()
    const d = data()
    d.settings = { ...d.settings, extras: true }
    const plan = (id: string, name: string, start: string, extra = {}) => ({ id, name, goal: '', start, end: '2027-03-31', finished: false, updatedAt: at, ...extra })
    d.plans = [plan('s1', 'Faster builds', '2027-03-01', { sprint: true }), plan('s2', 'Easier on the phone', '2027-03-02', { sprint: true }), plan('f', 'Spring clean', '2027-03-05')]
    d.tasks[0] = { ...d.tasks[0], focusId: 's2', done: true }
    const onDropPlan = vi.fn()
    const { container, unmount } = render(inBuilder({ data: d, onDropPlan }))
    const box = container.querySelector('.running-plan') as HTMLElement
    expect(box.textContent).toBe('Current sprintEasier on the phone1 of 1 done · 29 days left')
    expect(box.querySelector('a')?.getAttribute('href')).toBe('#/builder/sprints/s2')
    expect(container.querySelectorAll('.running-plan select')).toHaveLength(0)
    fireEvent.drop(box, { dataTransfer: { types: ['application/x-planner-task'], getData: () => 'b' } })
    expect(onDropPlan).toHaveBeenCalledWith('b', 's2')
    act(() => { rememberSprint('s1') })
    expect(container.querySelector('.running-plan .name')?.textContent).toBe('Faster builds')
    unmount()
    d.settings = { ...d.settings, extras: false }
    render(inBuilder({ data: d }))
    expect(document.querySelector('.running-plan')).toBeNull()
    expect(screen.queryByRole('link', { name: 'Sprints' })).toBeNull()
    localStorage.clear()
  })
})
