// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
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
