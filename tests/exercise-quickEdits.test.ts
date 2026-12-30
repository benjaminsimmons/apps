import { describe, expect, it } from 'vitest'
import { changeSets, copyDay, moveDay, planInputs, scaleTargets, swapExercise, targetsFromLogs } from '../src/exercise/quickEdits.ts'
import type { ItemInput } from '../src/exercise/planItems.ts'
import type { Amounts } from '../src/exercise/types.ts'
import { sampleData, samplePlan } from './exercise-fixtures.ts'

const one = (target: Amounts, sets = 2): ItemInput => ({ day: 'mon', exerciseId: 'squat', sets, target })
const scale = (target: Amounts, percent: number) => scaleTargets([one(target)], percent)[0].target

describe('quickEdits', () => {
  it('scale: each kind of number has its own rounding', () => {
    expect(scale({ reps: 12, seconds: 42, kilograms: 12, kilometres: 2 }, 10)).toEqual({ reps: 13, seconds: 45, kilograms: 13, kilometres: 2.2 })
    expect(scale({ reps: 12, seconds: 60, kilograms: 10, kilometres: 5 }, -30)).toEqual({ reps: 8, seconds: 40, kilograms: 7, kilometres: 3.5 })
    expect(scale({}, 10)).toEqual({})
  })
  it('scale-limits: a raise never lowers, a cut never raises, and nothing reaches 0', () => {
    expect(scale({ seconds: 12, kilograms: 1.2 }, 1)).toEqual({ seconds: 12, kilograms: 1.2 })
    expect(scale({ seconds: 13 }, -1)).toEqual({ seconds: 13 })
    expect(scale({ reps: 1, seconds: 5, kilograms: 0.5, kilometres: 0.1 }, -90)).toEqual({ reps: 1, seconds: 5, kilograms: 0.5, kilometres: 0.1 })
    expect(scale({ seconds: 3 }, -50), 'one already under the step stays').toEqual({ seconds: 3 })
  })
  it('sets stay from 1 to 20', () => {
    expect(changeSets([one({}, 1), one({}, 20), one({}, 3)], 1).map((i) => i.sets)).toEqual([2, 20, 4])
    expect(changeSets([one({}, 1), one({}, 20), one({}, 3)], -1).map((i) => i.sets)).toEqual([1, 19, 2])
  })
  it('days: copied to the end of another day, or moved there', () => {
    const items = planInputs(sampleData(), samplePlan())
    const at = (list: ItemInput[]) => list.map((i) => i.day + ' ' + i.exerciseId)
    expect(at(copyDay(items, 'mon', 'wed'))).toEqual(['mon squat', 'mon plank', 'wed pushup', 'fri squat', 'wed squat', 'wed plank'])
    expect(at(moveDay(items, 'mon', 'wed'))).toEqual(['wed pushup', 'fri squat', 'wed squat', 'wed plank'])
    expect(copyDay(items, 'mon', 'mon')).toEqual(items)
    expect(moveDay(items, 'mon', 'mon')).toEqual(items)
  })
  it('swap: on every day, keeping only targets the new exercise counts', () => {
    const items = planInputs(sampleData(), samplePlan())
    expect(swapExercise(sampleData(), items, 'squat', 'curl').filter((i) => i.exerciseId === 'curl').map((i) => i.target)).toEqual([{ reps: 10 }, {}])
    expect(swapExercise(sampleData(), items, 'squat', 'plank')[0]).toEqual({ day: 'mon', exerciseId: 'plank', sets: 2, target: {} })
  })
  it('logs: the best set of the last day logged, and no log leaves the target', () => {
    const items = planInputs(sampleData(), samplePlan())
    expect(targetsFromLogs(sampleData(), items).map((i) => i.target)).toEqual([{ reps: 12 }, { seconds: 25 }, { reps: 8 }, { reps: 12 }])
  })
  it('logs-weight: the heaviest set, not a light warm-up with more reps', () => {
    const data = sampleData()
    data.logs.push({ id: 'c', date: '2027-01-04', exerciseId: 'curl', sets: [{ reps: 12, kilograms: 20 }, { reps: 8, kilograms: 60 }], updatedAt: '2027-01-04T00:00:00.000Z' })
    expect(targetsFromLogs(data, [{ day: 'mon', exerciseId: 'curl', sets: 2, target: { reps: 10 } }])[0].target).toEqual({ reps: 8, kilograms: 60 })
  })
  it('inputs: an exercise that is gone is left out', () => {
    const data = sampleData()
    data.exercises = data.exercises.map((e) => (e.id === 'squat' ? { ...e, deleted: true } : e))
    expect(planInputs(data, samplePlan()).map((i) => i.exerciseId)).toEqual(['plank', 'pushup'])
  })
})
