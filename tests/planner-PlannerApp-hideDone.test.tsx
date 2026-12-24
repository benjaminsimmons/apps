// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { TextStore } from '../src/shared/storage.ts'
import type { FetchLike } from '../src/shared/driveStore.ts'
import { parseHash } from '../src/shared/router.ts'
import { DATA_FILE } from '../src/planner/persist.ts'
import { exportJson } from '../src/planner/transfer.ts'
import { PlannerApp } from '../src/planner/PlannerApp.tsx'
import { sampleData, sampleTask } from './planner-fixtures.ts'

const store = (): TextStore => {
  const files = new Map([[DATA_FILE, exportJson(sampleData([
    sampleTask('a', 'shop', { title: 'Buy milk' }),
    sampleTask('b', 'shop', { title: 'Milk the cow', done: true, completedAt: '2027-03-04T10:00:00.000Z' }),
  ]))]])
  return { kind: 'browser', label: 'This browser', read: async (n: string) => files.get(n) ?? null, write: async (n: string, t: string) => void files.set(n, t) }
}
const noFetch: FetchLike = async () => { throw new Error('no network in tests') }
const app = (hash: string) => (
  <PlannerApp store={store()} route={parseHash(hash)} appUrl="https://example.test/" canUseFolder={false}
    onUseBrowser={vi.fn()} onUseFolder={vi.fn()} onUseDrive={null} geminiKey="" onGeminiKey={vi.fn()} go={vi.fn()} fetchFn={noFetch} />
)
const loaded = () => waitFor(() => expect(screen.queryByText('Loading your tasks…')).toBeNull())
const completed = () => document.querySelector('details.completed summary')?.textContent ?? null

describe('PlannerApp: hide completed tasks in search', () => {
  it('search-hide-done: the search page\'s switch leaves done tasks out, keeps the Advanced search link, and is kept on this device', async () => {
    localStorage.clear()
    const first = render(app('#/planner/search?q=milk'))
    await loaded()
    expect(completed()).toBe('Completed (1)')
    expect(screen.getByRole('button', { name: 'Milk the cow' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Advanced search' })).toBeTruthy()
    await userEvent.click(screen.getByRole('switch', { name: 'Hide completed tasks' }))
    expect(completed()).toBeNull()
    expect(screen.queryByRole('button', { name: 'Milk the cow' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Buy milk' })).toBeTruthy()
    expect(JSON.parse(localStorage.getItem('planner-hide-done') ?? 'null')).toEqual(['search'])
    first.unmount()
    render(app('#/planner/search?q=milk'))
    await loaded()
    expect(screen.getByRole('switch', { name: 'Hide completed tasks' })).toHaveProperty('checked', true)
    expect(completed()).toBeNull()
  })
  it('search-hide-done: while hiding, a search that finds only done tasks says they are hidden', async () => {
    localStorage.setItem('planner-hide-done', JSON.stringify(['search']))
    const first = render(app('#/planner/search?q=cow'))
    await loaded()
    expect(screen.getByText('No tasks still to do match your search. Completed tasks are hidden.')).toBeTruthy()
    first.unmount()
    render(app('#/planner/search?q=nothing'))
    await loaded()
    expect(screen.getByText('No tasks match your search.')).toBeTruthy()
  })
  it('search-hide-done: hiding on the search page does not hide a list\'s completed tasks', async () => {
    localStorage.setItem('planner-hide-done', JSON.stringify(['search']))
    render(app('#/planner/list/shop'))
    await loaded()
    expect(completed()).toBe('Completed (1)')
    expect(screen.getByRole('switch', { name: 'Hide completed tasks' })).toHaveProperty('checked', false)
  })
})
