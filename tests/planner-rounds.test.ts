import { describe, expect, it } from 'vitest'
import { addRound } from '../src/planner/rounds.ts'
import { deleteTask } from '../src/planner/tasks.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'
import { reviewedTask } from './planner-work-fixtures.ts'

const NOW = new Date('2027-03-06T09:00:00.000Z')

describe('planner rounds ("Planner: documents in rounds, each approval tied to the exact text")', () => {
  it('next-round: a document is added as the next round of its type, the earlier rounds untouched', () => {
    const before = sampleData([reviewedTask()])
    const after = addRound(before, 'w', 'build review', 'Fixed the switch', 'gemini', NOW)
    const docs = after.tasks[0].work!.documents
    expect(docs.slice(0, -1)).toEqual(before.tasks[0].work!.documents)
    expect(docs.at(-1)).toEqual({ type: 'build review', round: 2, body: 'Fixed the switch', submittedAt: NOW.toISOString(), by: 'gemini' })
    expect(addRound(after, 'w', 'plan', 'The plan', 'claude', NOW).tasks[0].work!.documents.at(-1)?.round).toBe(1)
    expect(after.tasks[0].updatedAt).toBe(NOW.toISOString())
  })
  it('new-work: a task with no work order gets one holding just the document', () => {
    const t = addRound(sampleData([sampleTask('a', 'tasks')]), 'a', 'plan', 'The plan', 'claude', NOW).tasks[0]
    expect(t.work).toEqual({ roles: {}, steps: [], checks: [], cost: { claudeTokens: 0, geminiTokens: 0, qwenMinutes: 0 }, documents: [{ type: 'plan', round: 1, body: 'The plan', submittedAt: NOW.toISOString(), by: 'claude' }] })
  })
  it('refused: a blank document is refused, and a missing or deleted task leaves the data as it was', () => {
    const d = sampleData([sampleTask('a', 'tasks')])
    expect(() => addRound(d, 'a', 'plan', '  ', 'claude', NOW)).toThrow('Write the document first: it is blank.')
    expect(addRound(d, 'nope', 'plan', 'x', 'claude', NOW)).toBe(d)
    const gone = deleteTask(d, 'a', NOW)
    expect(addRound(gone, 'a', 'plan', 'x', 'claude', NOW)).toBe(gone)
  })
})
