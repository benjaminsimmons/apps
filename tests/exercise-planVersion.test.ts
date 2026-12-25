import { describe, expect, it } from 'vitest'
import { dayRows, keepDays, versionDraft, versionName } from '../src/exercise/planVersion.ts'
import type { ItemInput } from '../src/exercise/planItems.ts'
import { sampleData, samplePlan, walkingPlan } from './exercise-fixtures.ts'

const data = sampleData()
const plan = samplePlan()
const ANSWER: ItemInput[] = [
  { day: 'mon', exerciseId: 'squat', sets: 2, target: { reps: 10 } },
  { day: 'mon', exerciseId: 'plank', sets: 2, target: { seconds: 20 } },
  { day: 'wed', exerciseId: 'pushup', sets: 1, target: { reps: 8 } },
  { day: 'sat', exerciseId: 'walk', sets: 1, target: { kilometres: 2 } },
]
const MONDAY: ItemInput[] = [
  { day: 'mon', exerciseId: 'squat', sets: 2, target: { reps: 10 } },
  { day: 'mon', exerciseId: 'plank', sets: 2, target: { seconds: 20 } },
]

describe('planVersion', () => {
  it('day-rows', () => {
    expect(dayRows(data, plan, ANSWER)).toEqual([
      { id: 'mon', kind: 'same', title: 'Monday', lines: ['Now: Chair squat: 2 sets of 10 reps', 'Now: Plank on the knees: 2 sets of 20 s',
        'New: Chair squat: 2 sets of 10 reps', 'New: Plank on the knees: 2 sets of 20 s'] },
      { id: 'wed', kind: 'changed', title: 'Wednesday', lines: ['Now: Wall push-up: 2 sets of 8 reps', 'New: Wall push-up: 1 set of 8 reps'] },
      { id: 'fri', kind: 'removed', title: 'Friday', lines: ['Now: Chair squat: 3 sets'] },
      { id: 'sat', kind: 'new', title: 'Saturday', lines: ['New: Brisk walk: 1 set of 2 km'] },
    ])
  })

  it('keep-days', () => {
    const kept = keepDays(plan, ANSWER, ['wed', 'sat'])
    expect(kept).toEqual([...MONDAY,
      { day: 'wed', exerciseId: 'pushup', sets: 1, target: { reps: 8 } },
      { day: 'fri', exerciseId: 'squat', sets: 3, target: {} },
      { day: 'sat', exerciseId: 'walk', sets: 1, target: { kilometres: 2 } },
    ])
    expect(kept[0].target).not.toBe(plan.items[0].target)
    expect(keepDays(plan, ANSWER, ['fri'])).toEqual([...MONDAY, { day: 'wed', exerciseId: 'pushup', sets: 2, target: { reps: 8 } }])
    expect(plan.items).toHaveLength(4)
    expect(ANSWER).toHaveLength(4)
  })

  it('version-name', () => {
    expect(versionName('Gentle start', ['Gentle start', 'Walking'])).toBe('Gentle start (version 2)')
    expect(versionName('Gentle start (version 2)', ['Gentle start', 'Gentle start (version 2)', 'Gentle start (version 4)'])).toBe('Gentle start (version 5)')
    expect(versionName('Legs (easy)', ['Legs (easy)', 'Legs (easy) (version 2)'])).toBe('Legs (easy) (version 3)')
    expect(versionName('Walk (version two)', ['Walk (version two)'])).toBe('Walk (version two) (version 2)')
    const long = 'a'.repeat(100)
    expect(versionName(long, [long])).toBe('a'.repeat(88) + ' (version 2)')
  })

  it('version-draft', () => {
    expect(versionDraft(data, plan, ANSWER, ['wed'])).toEqual({
      name: 'Gentle start (version 2)',
      items: [...MONDAY, { day: 'wed', exerciseId: 'pushup', sets: 1, target: { reps: 8 } }, { day: 'fri', exerciseId: 'squat', sets: 3, target: {} }],
      skipped: 0,
    })
    const withOld = { ...data, plans: [...data.plans, walkingPlan({ id: 'v2', name: 'Gentle start (version 2)' })] }
    expect(versionDraft(withOld, plan, ANSWER, ['wed'])?.name).toBe('Gentle start (version 3)')
    const deletedOld = { ...data, plans: [...data.plans, walkingPlan({ id: 'v2', name: 'Gentle start (version 2)', deleted: true })] }
    expect(versionDraft(deletedOld, plan, ANSWER, ['wed'])?.name).toBe('Gentle start (version 2)')
    const onlySaturday: ItemInput[] = [{ day: 'sat', exerciseId: 'walk', sets: 1, target: { kilometres: 2 } }]
    expect(versionDraft(data, plan, onlySaturday, ['mon', 'wed', 'fri'])).toBeNull()
  })
})
