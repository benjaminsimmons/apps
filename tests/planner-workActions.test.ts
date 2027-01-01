import { describe, expect, it } from 'vitest'
import { workActions } from '../src/planner/workActions.ts'
import type { Change } from '../src/planner/usePlanner.ts'
import type { PlannerData } from '../src/planner/types.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'

const NOW = new Date('2027-03-06T09:00:00.000Z')
function runner(start: PlannerData) {
  let data = start
  return { get: () => data, run: (c: Change) => { try { data = c(data, NOW); return true } catch { return false } } }
}

describe('planner work actions', () => {
  it('submit: submitDocument adds the document as the next round and says whether it did', () => {
    const r = runner(sampleData([sampleTask('a', 'tasks')]))
    const a = workActions(r.run)
    const plan = (text: string) => '# A plan\n\n## What will be done\n- ' + text
    expect(a.submitDocument('a', 'plan', plan('this'), 'claude')).toBe(true)
    expect(a.submitDocument('a', 'plan', plan('that'), 'claude')).toBe(true)
    expect(a.submitDocument('a', 'plan', 'The plan, with no headings', 'claude')).toBe(false)
    expect(r.get().tasks[0].work!.documents.map((d) => [d.round, d.body])).toEqual([[1, plan('this')], [2, plan('that')]])
    expect(a.submitDocument('a', 'plan', ' ', 'claude')).toBe(false)
  })
  it('decide: decide records Ben\'s answer on the latest round and says whether it did', () => {
    const r = runner(sampleData([sampleTask('a', 'tasks')]))
    const a = workActions(r.run)
    a.submitDocument('a', 'build review', '## Summary\nReview\n## Recommendation\nApprove\n## Check before you answer\nNone.\n## What was built\n- x\n## Details\nNone.', 'gemini')
    expect(a.decide('a', 'build review', 'send back', [{ line: 2, text: 'Review', comment: 'More' }])).toBe(true)
    expect(r.get().tasks[0].decisions?.map((d) => [d.answer, d.comments])).toEqual([['send back', [{ line: 2, text: 'Review', comment: 'More' }]]])
    expect(a.decide('a', 'build review', 'send back', [])).toBe(false)
  })
  it('set-work: setWork saves the runner\'s work order and says whether it did', () => {
    const r = runner(sampleData([sampleTask('a', 'tasks')]))
    const a = workActions(r.run)
    const w = { roles: { build: 'qwen' }, steps: [], checks: [], cost: { claudeTokens: 0, geminiTokens: 0, qwenMinutes: 4 }, documents: [] }
    expect(a.setWork('a', w)).toBe(true)
    expect(r.get().tasks[0].work).toEqual(w)
    expect(a.setWork('a', { ...w, decisions: [] } as never)).toBe(false)
  })
  it('gemini-review: geminiReview saves Gemini\'s findings on the task and says whether it did', () => {
    const r = runner(sampleData([sampleTask('a', 'tasks')]))
    const a = workActions(r.run)
    expect(a.geminiReview('a', 'b', '- Nothing found.')).toBe(true)
    expect(r.get().tasks[0].notes).toContain('- Nothing found.')
    expect(a.geminiReview('a', 'b', '  ')).toBe(false)
  })
  it('start-work: startWork writes a work order on each task that can start and says whether it did ("Planner: start work on a task or a Focus plan from Planner")', () => {
    const r = runner(sampleData([sampleTask('a', 'tasks'), sampleTask('b', 'tasks')]))
    const a = workActions(r.run)
    expect(a.startWork(['a', 'b'])).toBe(true)
    expect(r.get().tasks.map((t) => [t.work?.startedAt, t.updatedAt])).toEqual([[NOW.toISOString(), NOW.toISOString()], [NOW.toISOString(), NOW.toISOString()]])
    expect(a.startWork(['a'])).toBe(false)
  })
})
