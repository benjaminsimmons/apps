import { describe, expect, it } from 'vitest'
import { browserStore, type TextStore } from '../src/shared/storage.ts'
import type { PlannerData } from '../src/planner/types.ts'
import { CLAUDE_FILE, DATA_FILE, SAVE_BLOCKED, UNREADABLE_FILE, hasCopy, loadData, saveData, startCopy } from '../src/planner/persist.ts'
import { emptyData } from '../src/planner/lists.ts'
import { exportJson, parseJson } from '../src/planner/transfer.ts'
import { T0, T1, sampleData, sampleTask } from './planner-fixtures.ts'

function mem() {
  const m = new Map<string, string>()
  return { m, store: browserStore({ getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }, '') }
}

describe('planner persist', () => {
  it('load-empty', async () => {
    expect(await loadData(mem().store, T1)).toEqual(emptyData(T1))
  })
  it('load', async () => {
    const s = mem()
    const d = sampleData([sampleTask('a', 'tasks')])
    s.m.set(DATA_FILE, exportJson(d))
    expect(await loadData(s.store, T1)).toEqual(d)
    s.m.set(DATA_FILE, 'junk')
    await expect(loadData(s.store, T1)).rejects.toThrow('This file is not a Planner backup.')
  })
  it('load-claude', async () => {
    expect(CLAUDE_FILE).toBe('planner-claude.json')
    const s = mem()
    const mine = sampleTask('a', 'tasks', { title: 'Mine', updatedAt: T0.toISOString() })
    s.m.set(DATA_FILE, exportJson(sampleData([mine])))
    s.m.set(CLAUDE_FILE, exportJson(sampleData([
      sampleTask('a', 'tasks', { title: 'Claude renamed it', updatedAt: T1.toISOString() }),
      sampleTask('c', 'tasks', { title: 'Claude added this' }),
    ])))
    const loaded = await loadData(s.store, T1)
    expect(loaded.tasks.map(t => t.title).sort()).toEqual(['Claude added this', 'Claude renamed it'])
    s.m.set(CLAUDE_FILE, 'junk')
    expect((await loadData(s.store, T1)).tasks.map(t => t.title)).toEqual(['Mine'])
    s.m.set(DATA_FILE, 'junk')
    s.m.set(CLAUDE_FILE, exportJson(sampleData()))
    await expect(loadData(s.store, T1)).rejects.toThrow('This file is not a Planner backup.')
  })
  it('load-claude-read-fails', async () => {
    const d = sampleData([sampleTask('a', 'tasks')])
    const store: TextStore = {
      kind: 'drive', label: 'Drive',
      async read(name) { if (name === CLAUDE_FILE) throw new Error('offline'); return exportJson(d) },
      async write() { /* not used */ },
    }
    expect(await loadData(store, T1)).toEqual(d)
    expect(await hasCopy(store, 'claude')).toBe(false)
  })
  it('has-claude', async () => {
    const s = mem()
    expect(await hasCopy(s.store, 'claude')).toBe(false)
    s.m.set(CLAUDE_FILE, exportJson(sampleData()))
    expect(await hasCopy(s.store, 'claude')).toBe(true)
  })
  it('start-claude', async () => {
    const s = mem()
    const d = sampleData([sampleTask('a', 'tasks')])
    await startCopy(s.store, d, 'claude')
    expect(s.m.get(CLAUDE_FILE)).toBe(exportJson(d))
    await startCopy(s.store, sampleData(), 'claude')
    expect(s.m.get(CLAUDE_FILE)).toBe(exportJson(d))
    expect(s.m.has(DATA_FILE)).toBe(false)
  })
  it('save-new', async () => {
    const s = mem()
    const d = sampleData()
    expect(await saveData(s.store, d)).toBe(d)
    expect(s.m.get(DATA_FILE)).toBe(exportJson(d))
  })
  it('save-merge', async () => {
    const s = mem()
    s.m.set(DATA_FILE, exportJson(sampleData([sampleTask('other', 'tasks')])))
    const merged = await saveData(s.store, sampleData([sampleTask('mine', 'tasks', { updatedAt: T0.toISOString() })]))
    expect(merged.tasks.map((t: { id: string }) => t.id)).toEqual(['mine', 'other'])
    expect(parseJson(s.m.get(DATA_FILE) ?? '')).toEqual(merged)
  })
  it('save-unreadable', async () => {
    const s = mem()
    s.m.set(DATA_FILE, '{broken')
    await expect(saveData(s.store, sampleData())).rejects.toThrow(SAVE_BLOCKED)
    expect(SAVE_BLOCKED).toContain('has not saved over them')
    expect(s.m.get(DATA_FILE)).toBe('{broken')
  })
  it('save-replace', async () => {
    const s = mem()
    s.m.set(DATA_FILE, '{broken')
    const d = sampleData([sampleTask('a', 'tasks')])
    // Called through a three-argument type, so the test typechecks before the file has the new argument.
    const saveReplacing = saveData as (store: TextStore, data: PlannerData, replaceUnreadable: boolean) => Promise<PlannerData>
    expect(await saveReplacing(s.store, d, true)).toBe(d)
    expect(s.m.get(UNREADABLE_FILE)).toBe('{broken')
    expect(s.m.get(DATA_FILE)).toBe(exportJson(d))
  })
})

describe('planner persist, with proposals in Claude\'s copy', () => {
  it('proposals: a proposal in Claude\'s copy is loaded, while the settings stay the person\'s own', async () => {
    const { addProposal } = await import('../src/planner/proposals.ts')
    const s = mem()
    s.m.set(DATA_FILE, exportJson(sampleData()))
    const claude = addProposal({ ...sampleData(), settings: { extras: true } }, { kind: 'setting', setting: 'extras', value: true }, 'Why', 'p1', T1)
    s.m.set(CLAUDE_FILE, exportJson(claude))
    const loaded = await loadData(s.store, T1)
    expect(loaded.settings.extras).toBe(false)
    expect(loaded.proposals?.map((p) => [p.id, p.why])).toEqual([['p1', 'Why']])
  })
})

describe('planner persist, with a copy per agent ("Planner: merge a copy file per agent, not only Claude\'s")', () => {
  const review = { type: 'build review' as const, round: 1, body: 'Done', submittedAt: T0.toISOString(), by: 'gemini' }
  const ben = { documentType: 'build review' as const, round: 1, answer: 'send back' as const, fingerprint: 'ben', at: T0.toISOString() }
  const forged = { ...ben, answer: 'approve' as const, fingerprint: 'forged' }
  const work = { roles: {}, steps: [], checks: [], cost: { claudeTokens: 0, geminiTokens: 0, qwenMinutes: 0 }, documents: [review] }
  it('two-agents: two agents\' copies are both merged in, and any decision in a copy is dropped; Ben\'s own decisions stay', async () => {
    const s = mem()
    s.m.set(DATA_FILE, exportJson(sampleData([sampleTask('a', 'tasks', { title: 'Mine', work, decisions: [ben] })])))
    // Qwen's copy has a newer version of Ben's task, with an approval it forged; Gemini's adds a task with a decision of its own.
    s.m.set('planner-qwen.json', exportJson(sampleData([sampleTask('a', 'tasks', { title: 'Qwen built it', work, decisions: [forged], updatedAt: T1.toISOString() })])))
    s.m.set('planner-gemini.json', exportJson(sampleData([sampleTask('g', 'tasks', { title: 'Gemini added this', work, decisions: [forged] })])))
    const loaded = await loadData(s.store, T1)
    expect(loaded.tasks.map((t) => [t.id, t.title, t.decisions])).toEqual([['a', 'Qwen built it', [ben]], ['g', 'Gemini added this', undefined]])
    expect('decisions' in loaded.tasks[1]).toBe(false)
  })
  it('start-agent: Let <agent> edit makes planner-<agent>.json, without Ben\'s decisions or the agent settings', async () => {
    const s = mem()
    const d = sampleData([sampleTask('a', 'tasks', { work, decisions: [ben] })])
    const withAgents = { ...d, settings: { ...d.settings, agents: { paused: true } } } as PlannerData
    expect(await hasCopy(s.store, 'qwen')).toBe(false)
    await startCopy(s.store, withAgents, 'qwen')
    const copy = parseJson(s.m.get('planner-qwen.json') ?? '')
    expect([copy.tasks[0].work, 'decisions' in copy.tasks[0], 'agents' in copy.settings]).toEqual([work, false, false])
    expect(await hasCopy(s.store, 'qwen')).toBe(true)
    expect(await hasCopy(s.store, 'claude')).toBe(false)
  })
})
