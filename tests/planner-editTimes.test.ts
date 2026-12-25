import { describe, expect, it } from 'vitest'
import { afterEdit } from '../src/planner/editTimes.ts'
import { mergeData } from '../src/planner/transfer.ts'
import { emptyData } from '../src/planner/lists.ts'
import type { PlannerData, Task } from '../src/planner/types.ts'

// "Planner: a record dated later than today always wins a merge"
const NOW = new Date('2027-01-04T09:00:00.000Z')
const AHEAD = '2027-06-01T12:00:00.000Z'

function task(id: string, title: string, updatedAt: string): Task {
  return { id, title, listId: 'l1', done: false, important: false, steps: [], notes: '', due: null, createdAt: updatedAt, completedAt: null, updatedAt } as unknown as Task
}
function data(tasks: Task[]): PlannerData {
  return { ...emptyData(NOW), tasks }
}

describe('afterEdit, which keeps an edit newer than the version it changed', () => {
  it('ahead: a record dated later than now, edited now, gets one millisecond after its old time', () => {
    const before = data([task('t1', 'Old', AHEAD)])
    const after = afterEdit(before, data([task('t1', 'New', NOW.toISOString())]), NOW)
    expect(after.tasks[0].updatedAt).toBe('2027-06-01T12:00:00.001Z')
    expect(after.tasks[0].title).toBe('New')
  })

  it('normal: a record dated earlier keeps the time of the edit, and records the change did not touch keep theirs', () => {
    const before = data([task('t1', 'Old', '2027-01-01T00:00:00.000Z'), task('t2', 'Ahead, untouched', AHEAD)])
    const after = afterEdit(before, data([task('t1', 'New', NOW.toISOString()), task('t2', 'Ahead, untouched', AHEAD)]), NOW)
    expect(after.tasks.map((t) => t.updatedAt)).toEqual([NOW.toISOString(), AHEAD])
  })

  it('restore: a time the change set to something other than now is left alone, so a restored backup keeps its times', () => {
    const before = data([task('t1', 'Old', AHEAD)])
    const after = afterEdit(before, data([task('t1', 'From the backup', '2026-12-01T00:00:00.000Z')]), NOW)
    expect(after.tasks[0].updatedAt).toBe('2026-12-01T00:00:00.000Z')
  })

  it('every-kind: lists, areas, Focus plans, custom fields and saved searches are kept ahead the same way', () => {
    const rec = (updatedAt: string) => ({ id: 'r1', name: 'R', updatedAt })
    const before = { ...data([]), lists: [rec(AHEAD)], areas: [rec(AHEAD)], plans: [rec(AHEAD)], fields: [rec(AHEAD)], searches: [rec(AHEAD)] } as unknown as PlannerData
    const now = rec(NOW.toISOString())
    const after = afterEdit(before, { ...before, lists: [now], areas: [now], plans: [now], fields: [now], searches: [now] } as unknown as PlannerData, NOW)
    for (const kind of ['lists', 'areas', 'plans', 'fields', 'searches'] as const) expect(after[kind]?.[0].updatedAt).toBe('2027-06-01T12:00:00.001Z')
  })

  it('merge: the edit wins a merge with the stale copy still dated ahead, as Claude\'s copy would be', () => {
    const stale = data([task('t1', 'Old', AHEAD)])
    const edited = afterEdit(stale, data([task('t1', 'New', NOW.toISOString())]), NOW)
    expect(mergeData(edited, stale).tasks[0].title).toBe('New')
    expect(mergeData(stale, edited).tasks[0].title).toBe('New')
  })

  it('same: a change that returns the same data returns it unchanged', () => {
    const before = data([task('t1', 'Old', AHEAD)])
    expect(afterEdit(before, before, NOW)).toBe(before)
  })
})

describe('afterEdit, when nothing was dated ahead', () => {
  it('kept: returns the change\'s own data, so code holding it (bulk undo) still has the same object', () => {
    const before = data([task('t1', 'Old', '2027-01-01T00:00:00.000Z')])
    const after = data([task('t1', 'New', NOW.toISOString())])
    expect(afterEdit(before, after, NOW)).toBe(after)
  })
})
