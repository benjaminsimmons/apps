import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { bestSet, history, trendPoints, trendSummary, type HistoryPoint } from '../src/exercise/progress.ts'
import type { ExerciseData } from '../src/exercise/types.ts'
import { STAMP, sampleData } from './exercise-fixtures.ts'

describe('exercise progress', () => {
  it('imports', () => {
    const source = readFileSync(fileURLToPath(new URL('../src/exercise/progress.ts', import.meta.url)), 'utf8')
    const froms = [...source.matchAll(/ from '([^']+)'/g)].map((m) => m[1])
    expect([...new Set(froms)].sort()).toEqual(['../shared/dates.ts', '../shared/records.ts', './format.ts', './types.ts'])
  })
  it('best', () => {
    expect(bestSet([{ reps: 10, kilograms: 5 }, { reps: 10, kilograms: 7 }, { reps: 8, kilograms: 9 }], ['reps', 'kilograms'])).toEqual({ reps: 10, kilograms: 7 })
    expect(bestSet([{ reps: 10 }, { reps: 10 }], ['reps'])).toEqual({ reps: 10 })
    expect(bestSet([{ kilograms: 9 }, { reps: 1 }], ['reps', 'kilograms'])).toEqual({ reps: 1 })
    expect(bestSet([], ['reps'])).toBeNull()
    expect(bestSet([{ reps: 1 }], [])).toBeNull()
    const first = { seconds: 20 }
    expect(bestSet([first, { seconds: 20 }], ['seconds'])).toBe(first)
  })
  it('history', () => {
    const d = sampleData()
    expect(history(d, 'squat')).toEqual([
      { date: '2026-12-28', best: { reps: 8 }, value: 8 },
      { date: '2027-01-01', best: { reps: 10 }, value: 10 },
      { date: '2027-01-04', best: { reps: 12 }, value: 12 },
    ])
    expect(history(d, 'plank')).toEqual([{ date: '2027-01-04', best: { seconds: 25 }, value: 25 }])
    expect(history(d, 'walk')).toEqual([])
    expect(history(d, 'nope')).toEqual([])
    const more: ExerciseData = {
      ...d,
      logs: [
        { id: 'z', date: '2027-01-01', exerciseId: 'squat', sets: [{ reps: 11 }], updatedAt: STAMP },
        ...d.logs.map((l) => (l.id === 'l1' ? { ...l, deleted: true } : l)),
      ],
    }
    expect(history(more, 'squat').map((p: HistoryPoint) => [p.date, p.value])).toEqual([['2027-01-01', 11], ['2027-01-04', 12]])
    const noType: ExerciseData = { ...d, types: d.types.map((t) => (t.id === 'reps' ? { ...t, deleted: true } : t)) }
    expect(history(noType, 'squat')).toEqual([])
  })
  it('points', () => {
    expect(trendPoints([8, 10, 12])).toEqual([{ x: 10, y: 90 }, { x: 150, y: 50 }, { x: 290, y: 10 }])
    expect(trendPoints([5, 7, 6])).toEqual([{ x: 10, y: 90 }, { x: 150, y: 10 }, { x: 290, y: 50 }])
    expect(trendPoints([1, 2, 3, 4])).toEqual([{ x: 10, y: 90 }, { x: 103.3, y: 63.3 }, { x: 196.7, y: 36.7 }, { x: 290, y: 10 }])
    expect(trendPoints([20])).toEqual([{ x: 150, y: 50 }])
    expect(trendPoints([4, 4])).toEqual([{ x: 10, y: 50 }, { x: 290, y: 50 }])
    expect(trendPoints([])).toEqual([])
  })
  it('summary', () => {
    const d = sampleData()
    expect(trendSummary(history(d, 'squat'), ['reps'])).toBe('From 8 reps on Mon 28 Dec to 12 reps on Mon 4 Jan. Best: 12 reps.')
    expect(trendSummary(history(d, 'plank'), ['seconds'])).toBe('Logged once: 25 s on Mon 4 Jan.')
    expect(trendSummary([], ['reps'])).toBe('Nothing logged yet.')
    expect(trendSummary(history(d, 'squat'), [])).toBe('Nothing logged yet.')
    const dip: HistoryPoint[] = [
      { date: '2027-01-01', best: { kilometres: 2 }, value: 2 },
      { date: '2027-01-02', best: { kilometres: 3.5 }, value: 3.5 },
      { date: '2027-01-03', best: { kilometres: 3 }, value: 3 },
    ]
    expect(trendSummary(dip, ['kilometres', 'seconds'])).toBe('From 2 km on Fri 1 Jan to 3 km on Sun 3 Jan. Best: 3.5 km.')
  })
})
