// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { TextStore } from '../src/shared/storage.ts'
import { parseHash } from '../src/shared/router.ts'
import { DATA_FILE } from '../src/planner/persist.ts'
import { FINISHED_FILE } from '../src/planner/finishedWork.ts'
import { PlannerApp } from '../src/planner/PlannerApp.tsx'
import { exportJson } from '../src/planner/transfer.ts'
import { FIRST_PASS_MS, NEXT_PASS_MS } from '../src/planner/useFinishedWork.ts'
import { sampleData } from './planner-fixtures.ts'
import { decision, reviewedTask } from './planner-work-fixtures.ts'

const task = () => { const t = reviewedTask(); return { ...t, done: true, completedAt: t.updatedAt, decisions: [decision(t.work!.documents[0], 'approve')] } }
const storeOf = (kind: TextStore['kind']) => {
  const files = new Map([[DATA_FILE, exportJson(sampleData([task()]))]])
  const store: TextStore = { kind, label: 'Tasks', read: async (n) => files.get(n) ?? null, write: async (n, t) => void files.set(n, t) }
  return { store, files }
}
const app = (store: TextStore, hash: string) => (
  <PlannerApp store={store} route={parseHash(hash)} appUrl="https://example.test/" canUseFolder={false} onUseBrowser={vi.fn()}
    onUseFolder={vi.fn()} onUseDrive={null} geminiKey="" onGeminiKey={vi.fn()} go={vi.fn()} fetchFn={vi.fn()} />
)
const wait = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms) })

describe('PlannerApp: finished work kept in its own file', () => {
  afterEach(() => { cleanup(); vi.useRealTimers(); window.localStorage.clear() })

  it('moves and opens: the text leaves the Planner file, and the review page still shows it', async () => {
    vi.useFakeTimers({ now: new Date('2027-03-08T10:00:00.000Z') })
    const { store, files } = storeOf('folder')
    const { rerender } = render(app(store, '#/planner/my-day'))
    await wait(10)   // the tasks load
    await wait(FIRST_PASS_MS + 100)
    expect(files.get(FINISHED_FILE)).toContain('Line one')
    expect(files.get(DATA_FILE)).toContain('Line one')
    await wait(NEXT_PASS_MS)
    expect(files.get(DATA_FILE)).not.toContain('Line one')
    rerender(app(store, '#/planner/review/w?doc=build%20review'))
    await wait(10)
    expect(screen.getAllByText(/Line one/).length).toBeGreaterThan(0)
    expect(screen.getByText('You have approved this round. A new answer replaces it.')).toBeTruthy()
    files.delete(FINISHED_FILE)
    rerender(app(store, '#/planner/my-day'))
    rerender(app(store, '#/planner/review/w?doc=build%20review'))
    await wait(10)
    expect(screen.getByRole('alert').textContent).toContain('The document could not be opened.')
  })
  it('browser only: nothing moves', async () => {
    vi.useFakeTimers({ now: new Date('2027-03-08T10:00:00.000Z') })
    const { store, files } = storeOf('browser')
    render(app(store, '#/planner/my-day'))
    await wait(10)   // the tasks load
    await wait(FIRST_PASS_MS + NEXT_PASS_MS * 2)
    expect(files.has(FINISHED_FILE)).toBe(false)
  })
})
