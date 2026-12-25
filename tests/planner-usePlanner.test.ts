// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { TextStore } from '../src/shared/storage.ts'
import { PlannerError, addList, emptyData } from '../src/planner/lists.ts'
import { DATA_FILE, UNREADABLE_FILE } from '../src/planner/persist.ts'
import { exportJson, parseJson } from '../src/planner/transfer.ts'
import { LOAD_FAILED, REFRESH_MS, systemClock, usePlanner, type Change } from '../src/planner/usePlanner.ts'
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
    const s1 = memStore(null)
    const { result } = renderHook(() => usePlanner(s1, clock))
    expect(result.current.loaded).toBe(false)
    expect(result.current.data).toEqual(emptyData(NOW))
  })
  it('loads', async () => {
    const d = sampleData([sampleTask('a', 'tasks')])
    const s2 = memStore(exportJson(d))
    const { result } = renderHook(() => usePlanner(s2, clock))
    await waitFor(() => expect(result.current.loaded).toBe(true))
    expect(result.current.data).toEqual(d)
  })
  it('early-list: a list added before the tasks have loaded is kept, with the saved tasks', async () => {
    const d = sampleData([sampleTask('a', 'tasks')])
    const store = memStore(exportJson(d))
    // Only the first read, the load, waits; the save's own read goes straight through.
    let release = () => {}
    let first = true
    const held: TextStore = { ...store, read: async (name: string) => { const text = store.read(name); if (name === DATA_FILE && first) { first = false; await new Promise<void>((done) => { release = done }) } return text } }
    const { result } = renderHook(() => usePlanner(held, clock))
    act(() => { result.current.run((data, now) => addList(data, 'Garden', 'garden', now)) })
    await act(async () => { release() })
    await waitFor(() => expect(result.current.loaded).toBe(true))
    expect(result.current.data.lists.map((l) => l.name)).toEqual(['Tasks', 'Shopping', 'Garden'])
    expect(result.current.data.tasks.map((t) => t.id)).toEqual(['a'])
    await waitFor(() => expect(parseJson(store.files.get(DATA_FILE) ?? '').lists.map((l) => l.name)).toContain('Garden'))
  })
  it('load-failed', async () => {
    const s3 = memStore('junk')
    const { result } = renderHook(() => usePlanner(s3, clock))
    await waitFor(() => expect(result.current.loaded).toBe(true))
    expect(result.current.message).toBe(LOAD_FAILED)
    expect(result.current.data).toEqual(emptyData(NOW))
  })
  it('today', () => {
    const s4 = memStore(null)
    const { result } = renderHook(() => usePlanner(s4, clock))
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
    const s5 = memStore(null)
    const { result } = renderHook(() => usePlanner(s5, clock))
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
  it('run-error-built', async () => {
    // The production build renames classes; the check must not depend on the name.
    const s9 = memStore(null)
    const { result } = renderHook(() => usePlanner(s9, clock))
    await waitFor(() => expect(result.current.loaded).toBe(true))
    const name = Object.getOwnPropertyDescriptor(PlannerError, 'name')
    Object.defineProperty(PlannerError, 'name', { value: 'y', configurable: true })
    try {
      let ok = true
      act(() => {
        ok = result.current.run(() => {
          throw new PlannerError('Give the list a name.')
        })
      })
      expect(ok).toBe(false)
      expect(result.current.message).toBe('Give the list a name.')
    } finally {
      if (name) Object.defineProperty(PlannerError, 'name', name)
    }
  })
  it('save-order', async () => {
    const files = new Map<string, string>()
    const pending: (() => void)[] = []
    let writing = 0
    let most = 0
    const s10: TextStore = {
      kind: 'browser', label: 'Test',
      read: async (name: string) => files.get(name) ?? null,
      write: (name: string, text: string) => new Promise<void>((resolve) => {
        writing += 1
        most = Math.max(most, writing)
        pending.push(() => { files.set(name, text); writing -= 1; resolve() })
      }),
    }
    const { result } = renderHook(() => usePlanner(s10, clock))
    await waitFor(() => expect(result.current.loaded).toBe(true))
    act(() => {
      result.current.run((d: PlannerData, now: Date) => addList(d, 'Home', 'h', now))
      result.current.run((d: PlannerData, now: Date) => addList(d, 'Work', 'w', now))
    })
    await waitFor(() => {
      for (const release of pending.splice(0)) release()
      expect(result.current.saveState).toBe('saved')
    })
    expect(most).toBe(1)
    expect(parseJson(files.get(DATA_FILE) ?? '').lists.map((l) => l.name)).toEqual(expect.arrayContaining(['Home', 'Work']))
  })
  it('replace-unreadable', async () => {
    const s11 = memStore('junk')
    const { result } = renderHook(() => usePlanner(s11, clock))
    await waitFor(() => expect(result.current.loaded).toBe(true))
    act(() => {
      result.current.run((d: PlannerData, now: Date) => addList(d, 'Home', 'h', now))
    })
    await waitFor(() => expect(result.current.saveState).toBe('failed'))
    expect(s11.files.get(DATA_FILE)).toBe('junk')
    act(() => {
      const runReplacing = result.current.run as (change: Change, replaceUnreadable: boolean) => boolean
      runReplacing((d: PlannerData, now: Date) => addList(d, 'Work', 'w', now), true)
    })
    await waitFor(() => expect(result.current.saveState).toBe('saved'))
    expect(s11.files.get(UNREADABLE_FILE)).toBe('junk')
    expect(parseJson(s11.files.get(DATA_FILE) ?? '').lists.map((l) => l.name)).toEqual(expect.arrayContaining(['Home', 'Work']))
  })
  it('save-failed', async () => {
    const s6 = memStore(null, true)
    const { result } = renderHook(() => usePlanner(s6, clock))
    await waitFor(() => expect(result.current.loaded).toBe(true))
    act(() => {
      result.current.run((d: PlannerData, now: Date) => addList(d, 'Home', 'h', now))
    })
    await waitFor(() => expect(result.current.saveState).toBe('failed'))
  })
  it('clear-message', async () => {
    const s7 = memStore('junk')
    const { result } = renderHook(() => usePlanner(s7, clock))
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
    const s8 = memStore(null)
    const { result, rerender } = renderHook(() => usePlanner(s8))
    rerender()
    expect(result.current.loaded).toBe(false)
  })
  it('refresh', async () => {
    const s = memStore(exportJson(sampleData([sampleTask('a', 'tasks', { title: 'Old title' })])))
    const timer = vi.spyOn(window, 'setInterval')
    const { result } = renderHook(() => usePlanner(s))
    await waitFor(() => expect(result.current.loaded).toBe(true))
    expect(REFRESH_MS).toBe(60_000)
    expect(timer.mock.calls.some((c) => c[1] === REFRESH_MS)).toBe(true)
    // Another app writes a newer copy of the task and a new task into the file.
    const outside = sampleData([
      sampleTask('a', 'tasks', { title: 'New title', updatedAt: '2030-01-01T00:00:00.000Z' }),
      sampleTask('b', 'tasks', { title: 'Added by Claude', updatedAt: '2030-01-01T00:00:00.000Z' }),
    ])
    s.files.set(DATA_FILE, exportJson(outside))
    const writes = s.files.get(DATA_FILE)
    act(() => { window.dispatchEvent(new Event('focus')) })
    await waitFor(() => expect(result.current.data.tasks.map((t) => t.title)).toEqual(['New title', 'Added by Claude']))
    expect(s.files.get(DATA_FILE)).toBe(writes)
    expect(result.current.saveState).toBe('saved')
    s.files.set(DATA_FILE, 'not json')
    act(() => { window.dispatchEvent(new Event('focus')) })
    await new Promise((r) => setTimeout(r, 20))
    expect(result.current.message).toBe('')
    expect(result.current.data.tasks).toHaveLength(2)
    timer.mockRestore()
  })
  it('refresh-now', async () => {
    const s = memStore(exportJson(sampleData([sampleTask('a', 'tasks', { title: 'Old title' })])))
    const { result } = renderHook(() => usePlanner(s, clock))
    await waitFor(() => expect(result.current.loaded).toBe(true))
    let said = ''
    await act(async () => { said = await result.current.refresh() })
    expect(said).toBe('Up to date')
    const writes = s.files.get(DATA_FILE)
    s.files.set(DATA_FILE, exportJson(sampleData([sampleTask('a', 'tasks', { title: 'New title', updatedAt: '2030-01-01T00:00:00.000Z' })])))
    const changed = s.files.get(DATA_FILE)
    await act(async () => { said = await result.current.refresh() })
    expect(said).toBe('Updated')
    expect(result.current.data.tasks[0].title).toBe('New title')
    expect(s.files.get(DATA_FILE)).toBe(changed)
    expect(writes).not.toBe(changed)
    expect(result.current.saveState).toBe('saved')
    s.files.set(DATA_FILE, 'not json')
    await act(async () => { said = await result.current.refresh() })
    expect(said).toBe('Could not read the file')
    expect(result.current.message).toBe('')
    expect(result.current.data.tasks[0].title).toBe('New title')
  })
})
