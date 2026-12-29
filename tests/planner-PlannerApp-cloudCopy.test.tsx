// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { FetchLike, FetchReply } from '../src/shared/driveStore.ts'
import { parseHash } from '../src/shared/router.ts'
import type { TextStore } from '../src/shared/storage.ts'
import { CLOUD_KEY } from '../src/planner/cloudCopy.ts'
import { DATA_FILE } from '../src/planner/persist.ts'
import { PlannerApp } from '../src/planner/PlannerApp.tsx'
import { exportJson } from '../src/planner/transfer.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'

const NOTICE = /Claude's changes from the cloud are not coming in/
const refused: FetchReply = { ok: false, status: 401, text: async () => '', json: async () => ({}) }
const storeOf = (kind: TextStore['kind']): TextStore => {
  const files = new Map([[DATA_FILE, exportJson(sampleData([sampleTask('a', 'shop', { title: 'Buy milk' })]))]])
  return { kind, label: 'Tasks', read: async (n) => files.get(n) ?? null, write: async (n, t) => void files.set(n, t) }
}
const app = (store: TextStore, hash: string, fetchFn: FetchLike) => (
  <PlannerApp store={store} route={parseHash(hash)} appUrl="https://example.test/" canUseFolder={false} onUseBrowser={vi.fn()}
    onUseFolder={vi.fn()} onUseDrive={null} geminiKey="" onGeminiKey={vi.fn()} go={vi.fn()} fetchFn={fetchFn} />
)
const save = () => window.localStorage.setItem(CLOUD_KEY, JSON.stringify({ repo: 'octo-org/planner-data', token: 'tok' }))

describe('PlannerApp: the cloud session\'s copy', () => {
  afterEach(() => { cleanup(); window.localStorage.clear() })

  it('refused: every page but Settings says a refused token, and Settings says it in its own section', async () => {
    save()
    const store = storeOf('folder')
    const fetchFn: FetchLike = async () => refused
    const { rerender } = render(app(store, '#/planner/my-day', fetchFn))
    expect((await screen.findByText(NOTICE)).textContent).toContain('GitHub did not accept the token')
    rerender(app(store, '#/planner/settings', fetchFn))
    expect(screen.queryByText(NOTICE)).toBeNull()
    expect(screen.getByText(/GitHub did not accept the token/)).toBeTruthy()
  })
  it('browser-only: with the tasks in this browser GitHub is not asked, and the saved token can still be removed', async () => {
    save()
    const fetchFn = vi.fn<FetchLike>(async () => refused)
    render(app(storeOf('browser'), '#/planner/settings', fetchFn))
    expect(await screen.findByText(/Planner is not reading the cloud copy from octo-org\/planner-data/)).toBeTruthy()
    expect(fetchFn).not.toHaveBeenCalled()
    const section = screen.getByRole('region', { name: 'Claude in the cloud' })
    await userEvent.click([...section.querySelectorAll('button')].find((b) => b.textContent === 'Remove') as HTMLElement)
    expect(window.localStorage.getItem(CLOUD_KEY)).toBeNull()
    expect(screen.queryByRole('region', { name: 'Claude in the cloud' })).toBeNull()
  })
  it('late-answer: an answer that comes after Remove says nothing', async () => {
    save()
    const store = storeOf('folder')
    const waiting: ((r: FetchReply) => void)[] = []
    let first = true
    const fetchFn: FetchLike = () => {
      if (first) { first = false; return Promise.resolve({ ...refused, status: 404 }) }
      return new Promise((done) => { waiting.push(done) })
    }
    const { rerender } = render(app(store, '#/planner/settings', fetchFn))
    const section = await screen.findByRole('region', { name: 'Claude in the cloud' })
    act(() => { window.dispatchEvent(new Event('focus')) })   // reads again
    await waitFor(() => expect(waiting.length).toBeGreaterThan(0))
    await userEvent.click([...section.querySelectorAll('button')].find((b) => b.textContent === 'Remove') as HTMLElement)
    rerender(app(store, '#/planner/my-day', fetchFn))
    await act(async () => { waiting.forEach((done) => done(refused)) })
    expect(screen.queryByText(NOTICE)).toBeNull()
  })
})
