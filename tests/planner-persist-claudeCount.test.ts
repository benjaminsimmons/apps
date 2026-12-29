import { describe, expect, it } from 'vitest'
import { browserStore, type TextStore } from '../src/shared/storage.ts'
import { CLAUDE_FILE, DATA_FILE, loadCounted, loadData, saveData } from '../src/planner/persist.ts'
import { exportJson } from '../src/planner/transfer.ts'
import { T1, sampleData, sampleTask } from './planner-fixtures.ts'

function mem() {
  const m = new Map<string, string>()
  return { m, store: browserStore({ getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }, '') }
}
const mine = sampleData([sampleTask('a', 'tasks')])
const claude = sampleData([
  sampleTask('a', 'tasks', { title: 'Claude renamed it', updatedAt: T1.toISOString() }),
  sampleTask('c', 'tasks', { title: 'Claude added this' }),
])

describe('planner persist: what Claude\'s copy brought', () => {
  it('load-counted and count-claude: the count is what Claude\'s copy alone brought, and the data is what loadData gives', async () => {
    const s = mem()
    s.m.set(DATA_FILE, exportJson(mine))
    expect(await loadCounted(s.store, T1)).toEqual({ data: await loadData(s.store, T1), claude: null, unsaved: false })
    s.m.set('planner-qwen.json', exportJson(sampleData([sampleTask('q', 'tasks')])))
    const qwenOnly = await loadCounted(s.store, T1)
    expect(qwenOnly.claude).toBeNull()
    expect(qwenOnly.data.tasks.map((t) => t.id).sort()).toEqual(['a', 'q'])
    s.m.set(CLAUDE_FILE, exportJson(claude))
    const both = await loadCounted(s.store, T1)
    expect(both.claude).toBe(2)
    expect(both.data.tasks.map((t) => t.id).sort()).toEqual(['a', 'c', 'q'])
    expect(both.data).toEqual(await loadData(s.store, T1))
    s.m.set(CLAUDE_FILE, exportJson(mine))
    expect((await loadCounted(s.store, T1)).claude).toBe(0)
  })
  it('count-claude-unread: a copy Planner cannot read, or whose read fails, was not merged in', async () => {
    const s = mem()
    s.m.set(DATA_FILE, exportJson(mine))
    s.m.set(CLAUDE_FILE, 'junk')
    expect((await loadCounted(s.store, T1)).claude).toBeNull()
    const failing: TextStore = {
      kind: 'drive', label: 'Drive',
      async read(name) { if (name === CLAUDE_FILE) throw new Error('offline'); return name === DATA_FILE ? exportJson(mine) : null },
      async write() { /* not used */ },
    }
    expect(await loadCounted(failing, T1)).toEqual({ data: mine, claude: null, unsaved: false })
  })
  it('unsaved: true while the file lacks what a copy brought, false once it is saved, and false when the person has no file yet', async () => {
    const s = mem()
    s.m.set(CLAUDE_FILE, exportJson(claude))
    expect((await loadCounted(s.store, T1)).unsaved).toBe(false)
    s.m.set(DATA_FILE, exportJson(mine))
    const loaded = await loadCounted(s.store, T1)
    expect(loaded.unsaved).toBe(true)
    await saveData(s.store, loaded.data)
    expect((await loadCounted(s.store, T1)).unsaved).toBe(false)
  })
  it('load-counted: a broken data file rejects, whatever Claude\'s copy holds', async () => {
    const s = mem()
    s.m.set(DATA_FILE, 'junk')
    s.m.set(CLAUDE_FILE, exportJson(claude))
    await expect(loadCounted(s.store, T1)).rejects.toThrow('This file is not a Planner backup.')
  })
})
