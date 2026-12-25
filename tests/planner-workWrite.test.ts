import { describe, expect, it } from 'vitest'
import { NOT_A_WORK_ORDER, ONLY_PLANNER, ROUND_TAKEN, SENT_KEPT, setWork, STEPS_KEPT } from '../src/planner/workWrite.ts'
import { deleteTask } from '../src/planner/tasks.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'
import { doc, reviewedTask, step, work } from './planner-work-fixtures.ts'

const NOW = new Date('2027-03-06T09:00:00.000Z')

describe('planner setWork ("Planner: merge a copy file per agent, not only Claude\'s")', () => {
  it('saves: a work order is saved on the task as read, and the task counts as changed now', () => {
    const w = work({ roles: { build: 'qwen' }, steps: [step('build', 'qwen')] })
    const t = setWork(sampleData([sampleTask('a', 'tasks')]), 'a', JSON.parse(JSON.stringify({ ...w, extra: 1 })), NOW).tasks[0]
    expect([t.work, t.updatedAt]).toEqual([w, NOW.toISOString()])
  })
  it('only-planner: a work order holding decisions, a stage or the agent settings is refused', () => {
    for (const k of ['decisions', 'stage', 'agents', 'paused', 'claudeRunningLow', 'waitingLimit']) {
      expect(() => setWork(sampleData([sampleTask('a', 'tasks')]), 'a', { ...work(), [k]: [] }, NOW)).toThrow(ONLY_PLANNER)
    }
    expect(() => setWork(sampleData([sampleTask('a', 'tasks')]), 'a', 'nonsense', NOW)).toThrow(NOT_A_WORK_ORDER)
  })
  it('append-only: steps are only added to, and a sent document never changes, but new steps and rounds may come', () => {
    const d = sampleData([reviewedTask()])
    const was = d.tasks[0].work!
    const more = { ...was, steps: [...was.steps, step('review', 'gemini')], documents: [...was.documents, doc('build review', 2, 'Fixed', 'gemini')] }
    expect(setWork(d, 'w', more, NOW).tasks[0].work).toEqual(more)
    expect(() => setWork(d, 'w', { ...was, steps: was.steps.slice(1) }, NOW)).toThrow(STEPS_KEPT)
    expect(() => setWork(d, 'w', { ...was, steps: [{ ...was.steps[0], result: 'failed' }, was.steps[1]] }, NOW)).toThrow(STEPS_KEPT)
    expect(() => setWork(d, 'w', { ...was, documents: [{ ...was.documents[0], body: 'Changed' }] }, NOW)).toThrow(SENT_KEPT)
    expect(() => setWork(d, 'w', { ...was, documents: [] }, NOW)).toThrow(SENT_KEPT)
    const same = was.documents[0]
    expect(() => setWork(d, 'w', { ...was, documents: [...was.documents, { ...same, body: 'Quietly corrected' }] }, NOW)).toThrow(ROUND_TAKEN)
  })
  it('unreadable: a step, check or document that cannot be read is refused, never dropped without a word', () => {
    const d = sampleData([sampleTask('a', 'tasks')])
    for (const k of ['steps', 'checks', 'documents']) expect(() => setWork(d, 'a', { ...work(), [k]: [{ nonsense: true }] }, NOW)).toThrow(NOT_A_WORK_ORDER)
  })
  it('missing: a task that is not there, or is deleted, leaves the data as it was', () => {
    const d = sampleData([sampleTask('a', 'tasks')])
    expect(setWork(d, 'nope', work(), NOW)).toBe(d)
    const gone = deleteTask(d, 'a', NOW)
    expect(setWork(gone, 'a', work(), NOW)).toBe(gone)
  })
})
