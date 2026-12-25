import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { exerciseActions, type ExerciseActions } from '../src/exercise/actions.ts'
import { deleteExercise } from '../src/exercise/library.ts'
import { BODYWEIGHT_OVER_50 } from '../src/exercise/starter.ts'
import { exportJson } from '../src/exercise/transfer.ts'
import { ExerciseError, emptyExerciseData, type ExerciseData, type Plan } from '../src/exercise/types.ts'
import type { Change } from '../src/exercise/useExercise.ts'
import { NOW, sampleData, sampleExercise } from './exercise-fixtures.ts'

function harness(start: ExerciseData = sampleData()): { a: ExerciseActions; data: () => ExerciseData; message: () => string } {
  let data = start
  let message = ''
  let n = 0
  const run = (change: Change): boolean => {
    try { data = change(data, NOW); message = ''; return true } catch (e) {
      if (e instanceof ExerciseError) { message = e.message; return false }
      throw e
    }
  }
  return { a: exerciseActions(run, () => 'id' + String(++n)), data: () => data, message: () => message }
}
const plan = (d: ExerciseData, id: string): Plan | undefined => d.plans.find((p) => p.id === id)

describe('exercise actions', () => {
  it('imports', () => {
    const source = readFileSync(fileURLToPath(new URL('../src/exercise/actions.ts', import.meta.url)), 'utf8')
    for (const name of ['addType', 'deleteType', 'addExercise', 'updateExercise', 'deleteExercise', 'addPlan', 'renamePlan', 'deletePlan', 'copyPlan',
      'setPlanActive', 'addPlanItem', 'removePlanItem', 'replacePlanItems', 'applyTemplate', 'addLog', 'deleteLog', 'renamePage', 'deletePage']) {
      expect(source, name).toContain(name + ' as ' + name + 'Data')
    }
    const froms = [...source.matchAll(/ from '([^']+)'/g)].map((m) => m[1])
    expect([...new Set(froms)].sort()).toEqual(['../shared/answerUndo.ts', '../shared/records.ts', '../shared/savedPages.ts', './draft.ts', './library.ts', './log.ts', './planItems.ts', './plans.ts', './templates.ts', './transfer.ts', './types.ts', './useExercise.ts'])
    expect(source).toContain('addPage as addPageData')
  })
  it('new-ids', () => {
    const h = harness()
    expect(h.a.addType({ name: 'Swim', measures: ['kilometres'] })).toBe(true)
    expect(h.data().types.at(-1)?.id).toBe('id1')
    expect(h.a.addExercise({ name: 'Lunge', typeId: 'reps', howTo: '' })).toBe(true)
    expect(h.data().exercises.at(-1)?.id).toBe('id2')
    expect(h.a.addPlan('Mornings')).toBe('id3')
    expect(h.a.addPlan(' ')).toBeNull()
    expect(h.message()).toBe('Give the plan a name.')
    expect(h.a.copyPlan('plan1')).toBe('id5')
    expect(plan(h.data(), 'id5')?.name).toBe('Copy of Gentle start')
    expect(h.a.copyPlan('nope')).toBeNull()
    expect(h.a.applyTemplate(BODYWEIGHT_OVER_50)).toBe('id7')
    expect(plan(h.data(), 'id7')?.items).toHaveLength(21)
    expect(h.a.addPlanItem('id3', { day: 'sun', exerciseId: 'squat', sets: 1, target: {} })).toBe(true)
    expect(plan(h.data(), 'id3')?.items[0].id).toBe('id8')
    expect(h.a.addLog({ date: '2027-01-04', exerciseId: 'pushup', sets: [{ reps: 6 }] })).toBe(true)
    expect(h.data().logs.at(-1)?.id).toBe('id9')
    expect(h.a.addLog({ date: '2027-01-04', exerciseId: 'pushup', sets: [] })).toBe(false)
    expect(h.message()).toBe('Fill in at least one set.')
  })
  it('save-draft', () => {
    const h = harness()
    const id = h.a.saveDraft({ name: 'Gemini week', skipped: 1, items: [
      { day: 'tue', exerciseId: 'squat', sets: 2, target: { reps: 8 } },
      { day: 'thu', exerciseId: 'plank', sets: 2, target: { seconds: 15 } },
    ] })
    expect(id).toBe('id1')
    const p = plan(h.data(), 'id1')
    expect(p).toMatchObject({ name: 'Gemini week', active: true })
    expect(p?.items.map((i) => i.id)).toEqual(['id2', 'id3'])
    expect(p?.items[1]).toEqual({ id: 'id3', day: 'thu', exerciseId: 'plank', sets: 2, target: { seconds: 15 } })
    const before = h.data().plans.length
    expect(h.a.saveDraft({ name: 'Bad', skipped: 0, items: [] })).toBeNull()
    expect(h.message()).toBe('A plan needs at least one exercise.')
    expect(h.data().plans).toHaveLength(before)
  })
  it('adjust', () => {
    const h = harness()
    expect(h.a.adjustPlan('plan1', { name: 'Ignored', skipped: 0, items: [{ day: 'sat', exerciseId: 'walk', sets: 1, target: { kilometres: 3 } }] })).toBe(true)
    expect(plan(h.data(), 'plan1')).toMatchObject({ name: 'Gentle start', items: [{ id: 'id1', day: 'sat', exerciseId: 'walk', sets: 1, target: { kilometres: 3 } }] })
    expect(h.a.adjustPlan('nope', { name: 'x', skipped: 0, items: [{ day: 'sat', exerciseId: 'walk', sets: 1, target: {} }] })).toBe(false)
    expect(h.message()).toBe('That plan no longer exists.')
  })
  it('the-rest', () => {
    const h = harness()
    expect(h.a.updateExercise('pushup', { name: 'Push-up', typeId: 'reps', howTo: 'Push.' })).toBe(true)
    expect(h.data().exercises[1].name).toBe('Push-up')
    expect(h.a.deleteType('reps')).toBe(false)
    expect(h.message()).toBe('An exercise uses this type. Change or delete that exercise first.')
    expect(h.a.deleteExercise('walk')).toBe(true)
    expect(h.a.deleteType('walk')).toBe(true)
    expect(h.data().types[3].deleted).toBe(true)
    expect(h.a.renamePlan('plan1', 'Easy')).toBe(true)
    expect(plan(h.data(), 'plan1')?.name).toBe('Easy')
    expect(h.a.setPlanActive('plan1', false)).toBe(true)
    expect(plan(h.data(), 'plan1')?.active).toBe(false)
    expect(h.a.removePlanItem('plan1', 'i1')).toBe(true)
    expect(plan(h.data(), 'plan1')?.items.map((i) => i.id)).toEqual(['i2', 'i3', 'i4'])
    expect(h.a.deleteLog('l1')).toBe(true)
    expect(h.data().logs[0].deleted).toBe(true)
    expect(h.a.deletePlan('plan2')).toBe(true)
    expect(plan(h.data(), 'plan2')?.deleted).toBe(true)
  })
  it('restore', () => {
    const backup = sampleData()
    backup.exercises.push(sampleExercise('gone', 'Gone', 'reps', { deleted: true }))
    const h = harness(emptyExerciseData())
    expect(h.a.restore(exportJson(backup))).toBe(5)
    expect(h.data().exercises).toHaveLength(6)
    expect(h.data().plans).toHaveLength(2)
    expect(h.data().logs).toHaveLength(4)
    expect(h.data().types).toHaveLength(4)
    expect(h.a.restore('junk')).toBeNull()
    expect(h.message()).toBe('This file is not an Exercise planner backup.')
  })
  it('restore-wins', () => {
    const h = harness(deleteExercise(sampleData(), 'squat', NOW))
    expect(h.a.restore(exportJson(sampleData()))).toBe(5)
    expect(h.data().exercises[0].deleted).toBeUndefined()
    expect(plan(h.data(), 'plan1')?.items).toHaveLength(4)
  })
  it('restore-replaces', () => {
    const flags: (boolean | undefined)[] = []
    let data = emptyExerciseData()
    const run = (change: Change, replaceUnreadable?: boolean): boolean => { flags.push(replaceUnreadable); data = change(data, NOW); return true }
    const a = exerciseActions(run, () => 'x')
    expect(a.restore(exportJson(sampleData()))).toBe(5)
    expect(a.renamePlan('plan1', 'Easy')).toBe(true)
    expect(flags).toEqual([true, undefined])
    expect(data.plans).toHaveLength(2)
  })
  it('apply-answer', () => {
    const start = sampleData()
    const h = harness(start)
    const file = sampleData()
    file.plans = file.plans.map((p: Plan) => (p.id === start.plans[0].id ? { ...p, name: 'Stronger knees' } : p))
    file.exercises.push(sampleExercise('lunge', 'Lunge', 'reps'))
    const applied = h.a.applyAnswer(exportJson(file))
    expect(applied?.count).toBe(2)
    expect(applied?.undo.before).toBe(start)
    expect(h.data().plans[0].name).toBe('Stronger knees')
    expect(h.data().exercises.some((e: { id: string }) => e.id === 'lunge')).toBe(true)
    if (applied === null) throw new Error('not applied')
    expect(h.a.undoAnswer(applied.undo)).toBe(true)
    expect(h.data().plans[0].name).toBe(start.plans[0].name)
    expect(h.data().exercises.find((e: { id: string }) => e.id === 'lunge')?.deleted).toBe(true)
    expect(h.a.applyAnswer('junk')).toBeNull()
    expect(h.message()).toBe('This file is not an Exercise planner backup.')
  })
  it('pages', () => {
    const h = harness()
    const html = '<!DOCTYPE html><html><body>Hi</body></html>'
    expect(h.a.savePage('  My chart ', html)).toBe(true)
    expect(h.data().pages).toEqual([{ id: 'id1', updatedAt: NOW.toISOString(), name: 'My chart', html, savedOn: '2027-01-04' }])
    expect(h.a.renamePage('id1', 'Week chart')).toBe(true)
    expect(h.data().pages?.[0].name).toBe('Week chart')
    expect(h.a.renamePage('id1', '  ')).toBe(false)
    expect(h.message()).toBe('Give the page a name.')
    expect(h.a.savePage('', html)).toBe(false)
    expect(h.a.deletePage('id1')).toBe(true)
    expect(h.data().pages?.[0].deleted).toBe(true)
    expect(h.a.deletePage('id1')).toBe(false)
    expect(h.message()).toBe('That page no longer exists.')
  })
})
