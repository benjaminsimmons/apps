// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { TextStore } from '../src/shared/storage.ts'
import { PlannerError, addList, emptyData } from '../src/planner/lists.ts'
import { DATA_FILE } from '../src/planner/persist.ts'
import { exportJson, parseJson } from '../src/planner/transfer.ts'
import { LOAD_FAILED, systemClock, usePlanner } from '../src/planner/usePlanner.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'
import type { PlannerData } from '../src/planner/types.ts'

const NOW = new Date(2027, 2, 2, 9, 30)
const clock = () => NOW

function memStore(initial: string | null, failWrites = false): TextStore & { files: Map<string, string> } {
  const files = new Map<string, string>()
  if (initial !== null) files.set(DATA_FILE, initial)
  return {
    kind: 'browser', label: 'Test', files,
    read: async (name: string) => files.get(name) ?? null,
    write: async (name: string, text: string) => {
      if (failWrites) throw new Error('disk full')
      files.set(name, text)
    },
  }
}

describe('usePlanner', () => {
  it('starts-empty', () => {
    const { result } = renderHook(() => usePlanner(memStore(null), clock))
    expect(result.current.loaded).toBe(false)
    expect(result.current.data).toEqual(emptyData(NOW))
  })
  it('loads', async () => {
    const d = sampleData([sampleTask('a', 'tasks')])
    const { result } = renderHook(() => usePlanner(memStore(exportJson(d)), clock))
    await waitFor(() => expect(result.current.loaded).toBe(true))
    expect(result.current.data).toEqual(d)
  })
  it('load-failed', async () => {
    const { result } = renderHook(() => usePlanner(memStore('junk'), clock))
    await waitFor(() => expect(result.current.loaded).toBe(true))
    expect(result.current.message).toBe(LOAD_FAILED)
    expect(result.current.data).toEqual(emptyData(NOW))
  })
  it('today', () => {
    const { result } = renderHook(() => usePlanner(memStore(null), clock))
    expect(result.current.today).toBe('2027-03-02')
  })
  it('run-ok', async () => {
    const store = memStore(null)
    const { result } = renderHook(() => usePlanner(store, clock))
    await waitFor(() => expect(result.current.loaded).toBe(true))
    let ok = false
    act(() => {
      ok = result.current.run((d: PlannerData, now: Date) => addList(d, 'Home', 'h', now))
    })
    expect(ok).toBe(true)
    expect(result.current.data.lists.map((l: { name: string }) => l.name)).toEqual(['Tasks', 'Home'])
    await waitFor(() => expect(result.current.saveState).toBe('saved'))
    expect(parseJson(store.files.get(DATA_FILE) ?? '').lists).toHaveLength(2)
  })
  it('run-error', async () => {
    const { result } = renderHook(() => usePlanner(memStore(null), clock))
    await waitFor(() => expect(result.current.loaded).toBe(true))
    const before = result.current.data
    let ok = true
    act(() => {
      ok = result.current.run(() => {
        throw new PlannerError('Give the list a name.')
      })
    })
    expect(ok).toBe(false)
    expect(result.current.message).toBe('Give the list a name.')
    expect(result.current.data).toBe(before)
    expect(() => result.current.run(() => {
      throw new Error('bug')
    })).toThrow('bug')
    act(() => {
      result.current.run((d: PlannerData, now: Date) => addList(d, 'Home', 'h', now))
    })
    expect(result.current.message).toBe('')
  })
  it('save-failed', async () => {
    const { result } = renderHook(() => usePlanner(memStore(null, true), clock))
    await waitFor(() => expect(result.current.loaded).toBe(true))
    act(() => {
      result.current.run((d: PlannerData, now: Date) => addList(d, 'Home', 'h', now))
    })
    await waitFor(() => expect(result.current.saveState).toBe('failed'))
  })
  it('clear-message', async () => {
    const { result } = renderHook(() => usePlanner(memStore('junk'), clock))
    await waitFor(() => expect(result.current.message).toBe(LOAD_FAILED))
    act(() => result.current.clearMessage())
    expect(result.current.message).toBe('')
  })
  it('store-switch', async () => {
    const first = memStore(exportJson(sampleData([sampleTask('a', 'tasks')])))
    const second = memStore(exportJson(sampleData([sampleTask('b', 'tasks')])))
    const { result, rerender } = renderHook(({ s }) => usePlanner(s, clock), { initialProps: { s: first as TextStore } })
    await waitFor(() => expect(result.current.loaded).toBe(true))
    rerender({ s: second })
    await waitFor(() => expect(result.current.data.tasks.map((t: { id: string }) => t.id)).toEqual(['a', 'b']))
    await waitFor(() => expect(parseJson(second.files.get(DATA_FILE) ?? '').tasks).toHaveLength(2))
  })
  it('default-clock', () => {
    const before = Date.now()
    const t = systemClock().getTime()
    expect(t).toBeGreaterThanOrEqual(before)
    const { result, rerender } = renderHook(() => usePlanner(memStore(null)))
    rerender()
    expect(result.current.loaded).toBe(false)
  })
})
