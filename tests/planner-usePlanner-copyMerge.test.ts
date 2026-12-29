// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { KeptCopy } from '../src/shared/deviceCopy.ts'
import type { TextStore } from '../src/shared/storage.ts'
import { CLAUDE_FILE, DATA_FILE } from '../src/planner/persist.ts'
import { exportJson } from '../src/planner/transfer.ts'
import { usePlanner } from '../src/planner/usePlanner.ts'
import { T1, sampleData, sampleTask } from './planner-fixtures.ts'

let now = new Date(2027, 2, 2, 9, 30)
const clock = () => now

function memStore(files: Map<string, string>): TextStore {
  return {
    kind: 'folder', label: 'Folder: tasks',
    read: async (name: string) => files.get(name) ?? null,
    write: async (name: string, text: string) => void files.set(name, text),
  }
}
const mine = sampleData([sampleTask('a', 'tasks')])
const claude = sampleData([
  sampleTask('a', 'tasks', { title: 'Claude renamed it', updatedAt: T1.toISOString() }),
  sampleTask('c', 'tasks', { title: 'Claude added this' }),
])

describe('usePlanner: when Claude\'s copy was last merged in', () => {
  it('copy-merge: the first load records when Claude\'s copy was merged in and how many changes it brought', async () => {
    now = new Date(2027, 2, 2, 9, 30)
    const store = memStore(new Map([[DATA_FILE, exportJson(mine)], [CLAUDE_FILE, exportJson(claude)]]))
    const { result } = renderHook(() => usePlanner(store, clock))
    expect(result.current.copyMerge).toBeUndefined()
    await waitFor(() => expect(result.current.copyMerge).toEqual({ at: now.toISOString(), changes: 2 }))
    expect(result.current.data.tasks.map((t) => t.id).sort()).toEqual(['a', 'c'])
  })
  it('save-brought: what a copy brought is saved to the person\'s file on loading and on Refresh, once', async () => {
    const files = new Map([[DATA_FILE, exportJson(mine)], [CLAUDE_FILE, exportJson(claude)]])
    let saves = 0
    const inner = memStore(files)
    const store: TextStore = { ...inner, write: async (name, text) => { saves += 1; await inner.write(name, text) } }
    const { result } = renderHook(() => usePlanner(store, clock))
    await waitFor(() => expect(files.get(DATA_FILE)).toContain('Claude added this'))
    expect(files.get(DATA_FILE)).toContain('Claude renamed it')
    await act(async () => { await result.current.refresh() })
    expect(saves).toBe(1)
    files.set('planner-qwen.json', exportJson(sampleData([sampleTask('q', 'tasks', { title: 'Qwen added this' })])))
    await act(async () => { await result.current.refresh() })
    await waitFor(() => expect(files.get(DATA_FILE)).toContain('Qwen added this'))
    await act(async () => { await result.current.refresh() })
    expect(saves).toBe(2)
  })
  it('save-brought-device: the same where this device keeps a copy, which ends in step and not waiting', async () => {
    const files = new Map([[DATA_FILE, exportJson(mine)], [CLAUDE_FILE, exportJson(claude)]])
    const kept = new Map<string, KeptCopy>()
    let saves = 0
    const inner = memStore(files)
    const store: TextStore = {
      ...inner, write: async (name, text) => { saves += 1; await inner.write(name, text) },
      device: {
        read: async (name) => kept.get(name) ?? null,
        update: async (name, make) => { const next = make(kept.get(name) ?? null); if (next !== null) kept.set(name, next); return kept.get(name) ?? null },
      },
    }
    const { result } = renderHook(() => usePlanner(store, clock))
    await waitFor(() => expect(files.get(DATA_FILE)).toContain('Claude added this'))
    await waitFor(() => expect(result.current.saveState).toBe('saved'))
    await act(async () => { await result.current.refresh() })
    await waitFor(() => expect(kept.get(DATA_FILE)).toMatchObject({ waiting: false }))
    expect(kept.get(DATA_FILE)?.text).toContain('Claude added this')
    expect(saves).toBe(1)
  })
  it('copy-merge: without Claude\'s copy nothing is recorded; Refresh records it once it is there, changed or not', async () => {
    now = new Date(2027, 2, 2, 9, 30)
    const files = new Map([[DATA_FILE, exportJson(mine)], ['planner-qwen.json', exportJson(claude)]])
    const store = memStore(files)
    const { result } = renderHook(() => usePlanner(store, clock))
    await waitFor(() => expect(result.current.loaded).toBe(true))
    expect(result.current.copyMerge).toBeUndefined()
    now = new Date(2027, 2, 2, 10, 0)
    files.set(CLAUDE_FILE, exportJson(mine))
    await act(async () => { await result.current.refresh() })
    expect(result.current.copyMerge).toEqual({ at: now.toISOString(), changes: 0 })
    now = new Date(2027, 2, 2, 10, 5)
    let said = ''
    await act(async () => { said = await result.current.refresh() })
    expect(said).toBe('Up to date')
    expect(result.current.copyMerge).toEqual({ at: now.toISOString(), changes: 0 })
  })
})
