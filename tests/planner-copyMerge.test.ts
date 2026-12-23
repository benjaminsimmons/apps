import { describe, expect, it } from 'vitest'
import { mergeChanges, mergeLine } from '../src/planner/copyMerge.ts'
import type { CustomField, PlannerData, Proposal, SavedSearch } from '../src/planner/types.ts'
import { sampleData, sampleTask, T0, T1 } from './planner-fixtures.ts'

const now = new Date(2027, 2, 2, 9, 30)
const ago = (ms: number) => new Date(now.getTime() - ms).toISOString()
const MIN = 60_000
const HOUR = 60 * MIN
const at0 = T0.toISOString()
const at1 = T1.toISOString()

const size: CustomField = { id: 'size', name: 'Size', type: 'text', updatedAt: at0 }
const open: SavedSearch = { id: 'open', name: 'Open', done: 'open', groups: [], updatedAt: at0 }
const tidy: Proposal = { id: 'p1', why: 'Tidier', change: { kind: 'setting', setting: 'extras', value: true }, updatedAt: at0 }

describe('planner copy merge', () => {
  it('count: new records and records with a changed time count, in every part, and the same ones do not', () => {
    const before: PlannerData = { ...sampleData([sampleTask('a', 'tasks'), sampleTask('b', 'tasks')]), fields: [size], searches: [open], proposals: [tidy] }
    expect(mergeChanges(before, before)).toBe(0)
    const after: PlannerData = {
      ...before,
      tasks: [before.tasks[0], { ...before.tasks[1], title: 'changed', updatedAt: at1 }, sampleTask('c', 'shop')],
      lists: [before.lists[0], { ...before.lists[1], updatedAt: at1 }],
      areas: [{ id: 'home', name: 'Home', updatedAt: at0 }],
      plans: [{ id: 'q1', name: 'Q1', goal: 'Ship', start: '2027-03-01', end: '2027-03-31', finished: false, updatedAt: at0 }],
      fields: [{ ...size, updatedAt: at1 }, { id: 'cost', name: 'Cost', type: 'number', updatedAt: at0 }],
      searches: [{ ...open, updatedAt: at1 }],
      proposals: [tidy, { id: 'p2', why: 'Clearer', change: { kind: 'setting', setting: 'moveButtons', value: true }, updatedAt: at0 }],
    }
    // tasks 2, lists 1, areas 1, plans 1, fields 2, searches 1, proposals 1
    expect(mergeChanges(before, after)).toBe(9)
  })
  it('count-parts: only the record parts count, and a part left out counts as empty', () => {
    const before = sampleData()
    expect(mergeChanges(before, { ...before, settings: { ...before.settings, extras: true } })).toBe(0)
    expect(mergeChanges({ ...before, fields: [size] }, before)).toBe(0)
    expect(mergeChanges(before, { ...before, fields: [size], proposals: [tidy] })).toBe(2)
  })
  it('never: before any merge the line says so', () => {
    expect(mergeLine(undefined, now)).toBe("Claude's copy has not been merged in yet.")
  })
  it('when: just now, minutes, hours, then the local date', () => {
    expect(mergeLine({ at: ago(20_000), changes: 2 }, now)).toBe("Claude's copy last merged in just now, bringing 2 changes.")
    expect(mergeLine({ at: ago(-5 * MIN), changes: 2 }, now)).toBe("Claude's copy last merged in just now, bringing 2 changes.")
    expect(mergeLine({ at: ago(MIN + 30_000), changes: 2 }, now)).toBe("Claude's copy last merged in 1 minute ago, bringing 2 changes.")
    expect(mergeLine({ at: ago(30 * MIN), changes: 3 }, now)).toBe("Claude's copy last merged in 30 minutes ago, bringing 3 changes.")
    expect(mergeLine({ at: ago(HOUR + 59 * MIN), changes: 3 }, now)).toBe("Claude's copy last merged in 1 hour ago, bringing 3 changes.")
    expect(mergeLine({ at: ago(5 * HOUR), changes: 3 }, now)).toBe("Claude's copy last merged in 5 hours ago, bringing 3 changes.")
    expect(mergeLine({ at: ago(24 * HOUR), changes: 3 }, now)).toBe("Claude's copy last merged in on 2027-03-01, bringing 3 changes.")
    // Just after midnight and just before it, local time: in any time zone but UTC, one of these falls on another day in UTC.
    expect(mergeLine({ at: new Date(2027, 1, 27, 0, 30).toISOString(), changes: 3 }, now)).toBe("Claude's copy last merged in on 2027-02-27, bringing 3 changes.")
    expect(mergeLine({ at: new Date(2027, 1, 27, 23, 30).toISOString(), changes: 3 }, now)).toBe("Claude's copy last merged in on 2027-02-27, bringing 3 changes.")
  })
  it('changes: no changes, 1 change, n changes', () => {
    expect(mergeLine({ at: ago(0), changes: 0 }, now)).toBe("Claude's copy last merged in just now, bringing no changes.")
    expect(mergeLine({ at: ago(0), changes: 1 }, now)).toBe("Claude's copy last merged in just now, bringing 1 change.")
    expect(mergeLine({ at: ago(0), changes: 12 }, now)).toBe("Claude's copy last merged in just now, bringing 12 changes.")
  })
})
