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
    sampleTask('b', 'tasks', { title: 'Milk the cow' }),
    sampleTask('c', 'shop', { title: 'Bread' }),
  ]))]])
  return { kind: 'browser', label: 'This browser', read: async (n: string) => files.get(n) ?? null, write: async (n: string, t: string) => void files.set(n, t) }
}
const noFetch: FetchLike = async () => { throw new Error('no network in tests') }
const app = (hash: string, go: (hash: string) => void) => (
  <PlannerApp store={store()} route={parseHash(hash)} appUrl="https://example.test/" canUseFolder={false}
    onUseBrowser={vi.fn()} onUseFolder={vi.fn()} onUseDrive={null} geminiKey="" onGeminiKey={vi.fn()} go={go} fetchFn={noFetch} />
)
const loaded = () => waitFor(() => expect(screen.queryByText('Loading your tasks…')).toBeNull())

// "Filtering and searching should be combined and available on each list and an easy way to do advanced searching called rather than pressing enter in search box"
describe('PlannerApp: searching from the top bar and from a list', () => {
  it('top-advanced: the Advanced button opens Advanced search with the words typed, without pressing Enter', async () => {
    localStorage.clear()
    const go = vi.fn()
    render(app('#/planner/my-day', go))
    await loaded()
    const box = screen.getByLabelText('Search tasks')
    await userEvent.type(box, ' milk ')
    await userEvent.click(screen.getByRole('button', { name: 'Advanced search' }))
    expect(go).toHaveBeenLastCalledWith('#/planner/advanced-search?q=milk')
    await userEvent.clear(box)
    await userEvent.click(screen.getByRole('button', { name: 'Advanced search' }))
    expect(go).toHaveBeenLastCalledWith('#/planner/advanced-search')
  })
  it('advanced-start: the address starts the search with Title or notes and the lists, and opening a task keeps them', async () => {
    localStorage.clear()
    const go = vi.fn()
    render(app('#/planner/advanced-search?q=milk&lists=shop,gone', go))
    await loaded()
    expect(screen.getByRole('heading', { name: 'Advanced search' })).toBeTruthy()
    expect(screen.getByLabelText('Title or notes contains')).toHaveProperty('value', 'milk')
    expect((screen.getByRole('checkbox', { name: 'Shopping' }) as HTMLInputElement).checked).toBe(true)
    expect((screen.getByRole('checkbox', { name: 'Tasks' }) as HTMLInputElement).checked).toBe(false)
    expect((screen.getByLabelText('Search tasks') as HTMLInputElement).value).toBe('milk')
    expect(screen.queryByRole('button', { name: 'Milk the cow' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Buy milk' }))
    expect(go).toHaveBeenLastCalledWith('#/planner/advanced-search?q=milk&lists=shop%2Cgone&task=a')
  })
  it('search-link: the Search page\'s Advanced search link carries the words searched', async () => {
    localStorage.clear()
    render(app('#/planner/search?q=milk', vi.fn()))
    await loaded()
    expect(screen.getByRole('link', { name: 'Advanced search' }).getAttribute('href')).toBe('#/planner/advanced-search?q=milk')
  })
  it('search-link: with nothing searched, the link opens a new Advanced search', async () => {
    localStorage.clear()
    render(app('#/planner/search', vi.fn()))
    await loaded()
    expect(screen.getByRole('link', { name: 'Advanced search' }).getAttribute('href')).toBe('#/planner/advanced-search')
  })
  it('advanced-start: a list\'s Advanced search on this list opens Advanced search with that list and the words typed in it', async () => {
    localStorage.clear()
    const go = vi.fn()
    render(app('#/planner/list/shop', go))
    await loaded()
    await userEvent.type(screen.getByLabelText('Search this list'), 'milk')
    await userEvent.click(screen.getByRole('button', { name: 'Advanced search on this list' }))
    expect(go).toHaveBeenLastCalledWith('#/planner/advanced-search?q=milk&lists=shop')
  })
})
