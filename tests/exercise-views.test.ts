import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { BODYWEIGHT_OVER_50 } from '../src/exercise/starter.ts'
import type { ExerciseData, Template } from '../src/exercise/types.ts'
import {
  itemText, liveExercises, livePlans, liveTypes, logRows, measuresOf, planDays, planFacts, progressRows, templateFacts, todayItems, typeUses, weekdayOf,
  type TodayItem,
} from '../src/exercise/views.ts'
import { STAMP, sampleData, sampleExercise, samplePlan, walkingPlan } from './exercise-fixtures.ts'

describe('exercise views', () => {
  it('imports', () => {
    const source = readFileSync(fileURLToPath(new URL('../src/exercise/views.ts', import.meta.url)), 'utf8')
    const froms = [...source.matchAll(/ from '([^']+)'/g)].map((m) => m[1])
    expect([...new Set(froms)].sort()).toEqual(['../shared/dates.ts', '../shared/records.ts', './format.ts', './progress.ts', './types.ts'])
  })
  it('lists', () => {
    const d: ExerciseData = { ...sampleData(), exercises: [...sampleData().exercises, sampleExercise('gone', 'Arm circles', 'reps', { deleted: true }), sampleExercise('b', 'bench dip', 'reps')] }
    expect(liveExercises(d).map((e) => e.name)).toEqual(['bench dip', 'Brisk walk', 'Chair squat', 'Dumbbell curl', 'Plank on the knees', 'Wall push-up'])
    expect(liveTypes(d).map((t) => t.name)).toEqual(['Hold', 'Strength', 'Walk', 'Weights'])
    expect(livePlans({ ...d, plans: [walkingPlan(), samplePlan({ id: 'x', name: 'Old', deleted: true }), samplePlan()] }).map((p) => p.name)).toEqual(['Gentle start', 'Walking'])
  })
  it('measures', () => {
    const d = sampleData()
    expect(measuresOf(d, 'curl')).toEqual(['reps', 'kilograms'])
    expect(measuresOf(d, 'nope')).toEqual([])
    expect(measuresOf({ ...d, types: d.types.map((t) => (t.id === 'weights' ? { ...t, deleted: true } : t)) }, 'curl')).toEqual([])
    expect(measuresOf({ ...d, exercises: d.exercises.map((e) => (e.id === 'curl' ? { ...e, deleted: true } : e)) }, 'curl')).toEqual([])
  })
  it('weekday', () => {
    expect(['2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07', '2027-01-08', '2027-01-09', '2027-01-10'].map(weekdayOf)).toEqual(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'])
  })
  it('today', () => {
    const d = sampleData()
    const items = todayItems(d, '2027-01-04')
    expect(items.map((t: TodayItem) => [t.key, t.exercise.name, t.target])).toEqual([
      ['plan1/i1', 'Chair squat', '2 sets of 10 reps'],
      ['plan1/i2', 'Plank on the knees', '2 sets of 20 s'],
    ])
    expect(items[0].plan.id).toBe('plan1')
    expect(items[1].measures).toEqual(['seconds'])
    expect(todayItems(d, '2027-01-05')).toEqual([])
    const both: ExerciseData = { ...d, plans: [walkingPlan({ active: true }), samplePlan()] }
    expect(todayItems(both, '2027-01-11').map((t: TodayItem) => t.key)).toEqual(['plan1/i1', 'plan1/i2', 'plan2/w1'])
    const noPlank: ExerciseData = { ...d, exercises: d.exercises.map((e) => (e.id === 'plank' ? { ...e, deleted: true } : e)) }
    expect(todayItems(noPlank, '2027-01-04').map((t: TodayItem) => t.key)).toEqual(['plan1/i1'])
  })
  it('done', () => {
    const d = sampleData()
    expect(todayItems(d, '2027-01-04').map((t: TodayItem) => t.done)).toEqual(['Done: 1 set, best 12 reps', 'Done: 2 sets, best 25 s'])
    expect(todayItems(d, '2027-01-11').map((t: TodayItem) => t.done)).toEqual(['', ''])
    const twice: ExerciseData = { ...d, logs: [...d.logs, { id: 'l5', date: '2027-01-04', exerciseId: 'squat', sets: [{ reps: 14 }, { reps: 9 }], updatedAt: STAMP }] }
    expect(todayItems(twice, '2027-01-04')[0].done).toBe('Done: 3 sets, best 14 reps')
    const gone: ExerciseData = { ...d, logs: d.logs.map((l) => (l.id === 'l3' ? { ...l, deleted: true } : l)) }
    expect(todayItems(gone, '2027-01-04')[0].done).toBe('')
  })
  it('start', () => {
    const d = sampleData()
    expect(todayItems(d, '2027-01-04').map((t: TodayItem) => t.start)).toEqual([[['10'], ['10']], [['20'], ['20']]])
    expect(todayItems(d, '2027-01-08')[0].start).toEqual([[''], [''], ['']])
    const curls: ExerciseData = { ...d, plans: [samplePlan({ items: [{ id: 'c', day: 'tue', exerciseId: 'curl', sets: 1, target: { kilograms: 5 } }] })] }
    expect(todayItems(curls, '2027-01-05')[0].start).toEqual([['', '5']])
  })
  it('plan-days', () => {
    const d = sampleData()
    const days = planDays(d, d.plans[0])
    expect(days.map((x) => [x.day, x.label])).toEqual([['mon', 'Monday'], ['wed', 'Wednesday'], ['fri', 'Friday']])
    expect(days[0].items.map((r) => [r.item.id, r.exercise.name, r.target])).toEqual([['i1', 'Chair squat', '2 sets of 10 reps'], ['i2', 'Plank on the knees', '2 sets of 20 s']])
    expect(days[2].items[0].target).toBe('3 sets')
    const shuffled = samplePlan({ items: [samplePlan().items[3], samplePlan().items[0]] })
    expect(planDays(d, shuffled).map((x) => x.day)).toEqual(['mon', 'fri'])
    expect(planDays(d, samplePlan({ items: [] }))).toEqual([])
  })
  it('plan-facts', () => {
    expect(planFacts(samplePlan())).toBe('3 days a week')
    expect(planFacts(walkingPlan())).toBe('1 day a week')
    expect(planFacts(samplePlan({ items: [] }))).toBe('No exercises yet')
  })
  it('template-facts', () => {
    expect(templateFacts(BODYWEIGHT_OVER_50)).toBe('7 exercises, 3 days a week')
    const one: Template = { ...BODYWEIGHT_OVER_50, plan: { name: 'x', items: [BODYWEIGHT_OVER_50.plan.items[0]] } }
    expect(templateFacts(one)).toBe('1 exercise, 1 day a week')
  })
  it('type-uses', () => {
    const d = sampleData()
    expect(typeUses(d, 'reps')).toBe(2)
    expect(typeUses(d, 'walk')).toBe(1)
    expect(typeUses({ ...d, exercises: d.exercises.map((e) => (e.id === 'walk' ? { ...e, deleted: true } : e)) }, 'walk')).toBe(0)
  })
  it('log-rows', () => {
    const d = sampleData()
    expect(logRows(d, 'squat')).toEqual([
      { id: 'l3', label: 'Mon 4 Jan', text: '12 reps' },
      { id: 'l2', label: 'Fri 1 Jan', text: '10 reps / 9 reps' },
      { id: 'l1', label: 'Mon 28 Dec', text: '8 reps / 8 reps' },
    ])
    const same: ExerciseData = { ...d, logs: [...d.logs, { id: 'l5', date: '2027-01-04', exerciseId: 'squat', sets: [{ reps: 5 }], updatedAt: STAMP }] }
    expect(logRows(same, 'squat').map((r) => r.id)).toEqual(['l5', 'l3', 'l2', 'l1'])
    expect(logRows(d, 'walk')).toEqual([])
  })
  it('progress-rows', () => {
    const rows = progressRows(sampleData())
    expect(rows.map((r) => r.exercise.name)).toEqual(['Chair squat', 'Plank on the knees'])
    expect(rows[0].points).toEqual([{ x: 10, y: 90 }, { x: 150, y: 50 }, { x: 290, y: 10 }])
    expect(rows[0].summary).toBe('From 8 reps on Mon 28 Dec to 12 reps on Mon 4 Jan. Best: 12 reps.')
    expect(rows[0].label).toBe('Best set each day for Chair squat')
    expect(rows[1].summary).toBe('Logged once: 25 s on Mon 4 Jan.')
  })
  it('item-text', () => {
    const d = sampleData()
    expect(itemText(d, { exerciseId: 'squat', sets: 2, target: { reps: 10 } })).toBe('Chair squat: 2 sets of 10 reps')
    expect(itemText(d, { exerciseId: 'curl', sets: 1, target: { reps: 8, kilograms: 6 } })).toBe('Dumbbell curl: 1 set of 8 reps, 6 kg')
    expect(itemText(d, { exerciseId: 'nope', sets: 3, target: { reps: 8 } })).toBe('Unknown exercise: 3 sets')
  })
})
