// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { BUILDER } from '../src/builder/builder.tsx'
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
    expect(pages).toEqual(['#/builder/waiting', '#/builder/agents', '#/builder/sprint-pick', '#/builder/focus', '#/builder/settings', '#/builder/guide', '#/builder/how-it-works', '#/planner/my-day', '#/'])
    expect(within(menu).getByRole('link', { name: /^Code/ }).getAttribute('href')).toBe('#/builder/list/code')
  })
  it('waiting: counts the work that waits and the tasks with the field set', () => {
    const d = data()
    d.tasks.push(onTestTask({ id: 'x' }))   // one task already has the field set
    render(inBuilder({ data: d }))
    expect(screen.getByRole('link', { name: /^Waiting for you/ }).textContent).toBe('Waiting for you2')
  })
  it('lists: the lists of the development areas come first and the rest fold away; every list shows until an area is chosen', () => {
    const d = data()
    d.settings = { ...d.settings, extras: true }
    const { unmount } = render(inBuilder({ data: d }))
    expect(screen.queryByText('Other lists')).toBeNull()
    unmount()
    d.settings = { ...d.settings, devAreas: ['dev'] }
    render(inBuilder({ data: d }))
    const others = screen.getByText('Other lists').closest('details') as HTMLDetailsElement
    expect(others.open).toBe(false)
    expect(within(others).getAllByRole('link', { hidden: true }).map((a) => a.querySelector('.name')?.textContent)).toEqual(['Shopping'])
    for (const name of [/^Code/, /^Tasks/]) expect(others.contains(screen.getByRole('link', { name }))).toBe(false)   // a list with no area, such as a new one, stays in sight
  })
  it('sprint-mode: with extras on, Sprint planning swaps the lists for the Focus plans and their tasks, and back', async () => {
    // "Have a sprint planning mode"
    localStorage.clear()
    const d = data()
    d.settings = { ...d.settings, extras: true }
    d.tasks[1] = { ...d.tasks[1], focusId: 'p1', title: 'Wash the windows' }
    d.plans = [{ id: 'p1', name: 'Spring clean', goal: '', start: '2027-03-01', end: '2027-03-31', finished: false, updatedAt: '2027-03-01T00:00:00.000Z' }]
    const onDropPlan = vi.fn(); const onLeavePlan = vi.fn()
    render(<BuilderMenu {...props({ data: d, onDropPlan, onLeavePlan })} />)
    const toggle = screen.getByRole('button', { name: 'Sprint planning' })
    expect(toggle.getAttribute('aria-pressed')).toBe('false')
    await userEvent.click(toggle)
    expect(toggle.getAttribute('aria-pressed')).toBe('true')
    expect(screen.queryByRole('link', { name: /^Waiting for you/ })).toBeNull()
    expect(screen.queryByRole('link', { name: /^Shopping/ })).toBeNull()
    expect(screen.queryByLabelText('New list')).toBeNull()
    expect(screen.getByRole('link', { name: 'Wash the windows' })).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Take "Wash the windows" off Spring clean' }))
    expect(onLeavePlan).toHaveBeenCalledWith('b')
    fireEvent.drop(screen.getByRole('group', { name: /Spring clean/ }), { dataTransfer: { types: ['application/x-planner-task'], getData: () => 'a' } })
    expect(onDropPlan).toHaveBeenCalledWith('a', 'p1')
    expect(screen.getByRole('link', { name: 'Settings' })).toBeTruthy()
    await userEvent.click(toggle)
    expect(screen.getByRole('link', { name: /^Waiting for you/ })).toBeTruthy()
  })
  it('sprint-extras-only: the Sprint planning button shows only with the planning extras on', () => {
    localStorage.setItem('planner-sprint-mode', '1')
    render(<BuilderMenu {...props()} />)
    expect(screen.queryByRole('button', { name: 'Sprint planning' })).toBeNull()
    expect(screen.getByRole('link', { name: /^Waiting for you/ })).toBeTruthy()
    localStorage.clear()
  })
})
