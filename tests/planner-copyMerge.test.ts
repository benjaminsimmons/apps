import { describe, expect, it } from 'vitest'
import { mergeChanges, mergeLine } from '../src/planner/copyMerge.ts'
import { sampleData, sampleTask, T0, T1 } from './planner-fixtures.ts'

const now = new Date('2027-03-02T09:30:00.000Z')
const ago = (ms: number) => new Date(now.getTime() - ms).toISOString()
const MIN = 60_000
const HOUR = 60 * MIN

describe('planner copy merge', () => {
  it('count: new records and records with a changed time count, the same ones do not', () => {
    const before = sampleData([sampleTask('a', 'tasks'), sampleTask('b', 'tasks')])
    expect(mergeChanges(before, before)).toBe(0)
    const after = {
      ...before,
      tasks: [before.tasks[0], { ...before.tasks[1], title: 'changed', updatedAt: T1.toISOString() }, sampleTask('c', 'shop')],
      lists: [before.lists[0], { ...before.lists[1], updatedAt: T1.toISOString() }],
      areas: [{ id: 'home', name: 'Home', updatedAt: T0.toISOString() }],
    }
    expect(mergeChanges(before, after)).toBe(4)
  })
  it('count: only lists, tasks, areas and plans count', () => {
    const before = sampleData()
    const after = { ...before, settings: { ...before.settings, extras: true } }
    expect(mergeChanges(before, after)).toBe(0)
  })
  it('never: before any merge the line says so', () => {
    expect(mergeLine(undefined, now)).toBe("Claude's copy has not been merged in yet.")
  })
  it('when: just now, minutes, hours, then the date', () => {
    expect(mergeLine({ at: ago(20_000), changes: 2 }, now)).toBe("Claude's copy last merged in just now, bringing 2 changes.")
    expect(mergeLine({ at: ago(-5 * MIN), changes: 2 }, now)).toBe("Claude's copy last merged in just now, bringing 2 changes.")
    expect(mergeLine({ at: ago(MIN + 30_000), changes: 2 }, now)).toBe("Claude's copy last merged in 1 minute ago, bringing 2 changes.")
    expect(mergeLine({ at: ago(30 * MIN), changes: 3 }, now)).toBe("Claude's copy last merged in 30 minutes ago, bringing 3 changes.")
    expect(mergeLine({ at: ago(HOUR + 59 * MIN), changes: 3 }, now)).toBe("Claude's copy last merged in 1 hour ago, bringing 3 changes.")
    expect(mergeLine({ at: ago(5 * HOUR), changes: 3 }, now)).toBe("Claude's copy last merged in 5 hours ago, bringing 3 changes.")
    expect(mergeLine({ at: '2027-02-27T23:59:00.000Z', changes: 3 }, now)).toBe("Claude's copy last merged in on 2027-02-27, bringing 3 changes.")
  })
  it('changes: no changes, 1 change, n changes', () => {
    expect(mergeLine({ at: ago(0), changes: 0 }, now)).toBe("Claude's copy last merged in just now, bringing no changes.")
    expect(mergeLine({ at: ago(0), changes: 1 }, now)).toBe("Claude's copy last merged in just now, bringing 1 change.")
    expect(mergeLine({ at: ago(0), changes: 12 }, now)).toBe("Claude's copy last merged in just now, bringing 12 changes.")
  })
})
