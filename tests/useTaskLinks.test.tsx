// @vitest-environment jsdom
import { renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useTaskLinks } from '../src/useTaskLinks.ts'
import type { Release } from '../src/shared/changelog.ts'
import type { TextStore } from '../src/shared/storage.ts'
import { exportJson } from '../src/planner/transfer.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'

const RELEASES: Release[] = [{ edition: 'test', build: 9, time: '2027-01-03T09:00:00Z', versions: { planner: '1.0.0' },
  changes: [{ app: 'planner', text: 'x', task: 'Task a' }, { app: 'planner', text: 'y', task: 'Somebody else\'s' }] }]
const storeWith = (read: TextStore['read']): TextStore => ({ kind: 'browser', label: 'This browser', read, write: () => Promise.resolve() })

describe('useTaskLinks ("Planner: release notes link to their tasks")', () => {
  it('links: only the tasks in this person\'s Planner, finished ones too', async () => {
    const data = sampleData([{ ...sampleTask('a', 'tasks'), title: 'Task a', done: true }, { ...sampleTask('b', 'tasks'), title: 'Not released' }])
    const store = storeWith(() => Promise.resolve(exportJson(data)))
    const { result } = renderHook(() => useTaskLinks(store, RELEASES, true))
    await waitFor(() => { expect([...result.current]).toEqual([['Task a', '#/builder?task=a']]) })
  })
  it('not-read: Planner\'s file is read only while the change log is open and names a task', () => {
    const read = vi.fn(() => Promise.resolve(null))
    const store = storeWith(read)
    renderHook(() => useTaskLinks(store, RELEASES, false))
    renderHook(() => useTaskLinks(store, [], true))
    expect(read).not.toHaveBeenCalled()
  })
  it('none: nothing saved yet, or a file that cannot be read, gives no links', async () => {
    for (const read of [() => Promise.resolve(null), () => Promise.reject(new Error('signed out')), () => Promise.resolve('{')]) {
      const store = storeWith(vi.fn(read))
      const { result, unmount } = renderHook(() => useTaskLinks(store, RELEASES, true))
      await waitFor(() => { expect(store.read).toHaveBeenCalled() })
      await new Promise((done) => setTimeout(done, 0))
      expect(result.current.size).toBe(0)
      unmount()
    }
  })
})
