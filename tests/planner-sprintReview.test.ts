import { describe, expect, it } from 'vitest'
import type { FocusPlan } from '../src/planner/types.ts'
import { sprintReview, type ReviewItem } from '../src/planner/sprintReview.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'

const at = '2027-03-01T00:00:00.000Z'
const plan = (extra: Partial<FocusPlan> = {}): FocusPlan => ({ id: 'p', name: 'Spring clean', goal: '', start: '2027-03-01', end: '2027-03-14', finished: true, updatedAt: at, ...extra })
const data = (p: FocusPlan) => {
  const d = sampleData([
    sampleTask('late', 'tasks', { title: 'Sort shed', focusId: 'p', done: true, completedAt: '2027-03-09T10:00:00.000Z', releaseNote: '  The shed has shelves now. ' }),
    sampleTask('nodate', 'tasks', { title: 'Sweep path', focusId: 'p', done: true, completedAt: null }),
    sampleTask('early', 'shop', { title: 'Buy boxes', focusId: 'p', done: true, completedAt: '2027-03-02T10:00:00.000Z' }),
    sampleTask('open', 'tasks', { title: 'Paint fence', focusId: 'p' }),
    sampleTask('gone', 'tasks', { title: 'Old job', focusId: 'p', done: true, completedAt: at, deleted: true }),
    sampleTask('left', 'tasks', { title: 'Clear garage', releaseNote: 'Half the garage is clear.' }),
    sampleTask('other', 'tasks', { title: 'Wash car', focusId: 'q', done: true, completedAt: at }),
  ])
  d.plans = [p, plan({ id: 'q', name: 'Other plan' })]
  return d
}
const titles = (items: ReviewItem[] | undefined) => (items ?? []).map((i) => i.task.title)

describe('planner sprintReview', () => {
  it('find-plan: a missing or deleted plan has no review', () => {
    expect(sprintReview(data(plan()), 'missing')).toBeNull()
    expect(sprintReview(data(plan({ deleted: true })), 'p')).toBeNull()
    expect(sprintReview(data(plan()), 'p')?.plan.name).toBe('Spring clean')
  })
  it('done: the plan\'s live done tasks, earliest completed first, with no completion time last', () => {
    expect(titles(sprintReview(data(plan()), 'p')?.done)).toEqual(['Buy boxes', 'Sort shed', 'Sweep path'])
  })
  it('left-open: a plan not finished leaves its tasks not done yet, and ignores carried', () => {
    const r = sprintReview(data(plan({ finished: false, carried: ['left'] })), 'p')
    expect(titles(r?.left)).toEqual(['Paint fence'])
    expect(r?.recorded).toBe(true)
  })
  it('left-finished: a finished plan lists the live tasks it carried over, once each, and not those done in it', () => {
    const r = sprintReview(data(plan({ carried: ['left', 'missing', 'left', 'early', 'gone', 7 as unknown as string] })), 'p')
    expect(titles(r?.left)).toEqual(['Clear garage'])
    expect(r?.recorded).toBe(true)
    const none = sprintReview(data(plan({ carried: [] })), 'p')
    expect(none?.left).toEqual([])
    expect(none?.recorded).toBe(true)
  })
  it('not-recorded: a finished plan with no carried list has nothing left and says it was not recorded', () => {
    const r = sprintReview(data(plan()), 'p')
    expect(r?.left).toEqual([])
    expect(r?.recorded).toBe(false)
    expect(sprintReview(data(plan({ carried: 'left' as unknown as string[] })), 'p')?.recorded).toBe(false)
  })
  it('item: each task has its list\'s name and its trimmed release note, or empty text', () => {
    const r = sprintReview(data(plan({ carried: ['left'] })), 'p')
    expect(r?.done.map((i) => [i.listName, i.note])).toEqual([['Shopping', ''], ['Tasks', 'The shed has shelves now.'], ['Tasks', '']])
    expect(r?.left.map((i) => i.note)).toEqual(['Half the garage is clear.'])
    const odd = data(plan())
    odd.tasks = [sampleTask('x', 'nowhere', { focusId: 'p', done: true, completedAt: at, releaseNote: 5 as unknown as string })]
    expect(sprintReview(odd, 'p')?.done.map((i) => [i.listName, i.note])).toEqual([['', '']])
  })
  it('never-mutates', () => {
    const d = data(plan({ carried: ['left'] }))
    const before = JSON.stringify(d)
    sprintReview(d, 'p')
    expect(JSON.stringify(d)).toBe(before)
  })
})
