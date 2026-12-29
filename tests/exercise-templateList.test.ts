import { describe, expect, it } from 'vitest'
import { linksOf } from '../src/exercise/links.ts'
import { TEMPLATES } from '../src/exercise/templateList.ts'
import { applyTemplate } from '../src/exercise/templates.ts'
import { exportJson, parseJson } from '../src/exercise/transfer.ts'
import { emptyExerciseData, MEASURES, WEEKDAYS } from '../src/exercise/types.ts'
import { templateFacts } from '../src/exercise/views.ts'
import { NOW } from './exercise-fixtures.ts'

const named = (id: string) => TEMPLATES.find((t) => t.id === id)!

describe('exercise template list', () => {
  it('lists-by-goal', () => {
    expect(TEMPLATES.map((t) => [t.name, templateFacts(t)])).toEqual([
      ['Getting started', '5 exercises, 3 days a week'],
      ['Bodyweight strength, over 50', '7 exercises, 3 days a week'],
      ['Building strength', '6 exercises, 2 days a week'],
      ['Training around a sore knee', '6 exercises, 3 days a week'],
      ['Relaxation and breathing', '4 exercises, 7 days a week'],
    ])
    expect(new Set(TEMPLATES.map((t) => t.id)).size).toBe(TEMPLATES.length)
  })
  it.each(TEMPLATES.map((t) => [t.name, t] as const))('complete: %s', (_name, t) => {
    expect(t.whoFor).toMatch(/\.$/)
    const types = new Map(t.types.map((x) => [x.id, x]))
    const exercises = new Map(t.exercises.map((e) => [e.id, e]))
    expect(new Set(t.plan.items.map((i) => i.id)).size, 'no item twice').toBe(t.plan.items.length)
    expect([...new Set(t.plan.items.map((i) => i.exerciseId))].sort(), 'every exercise is used').toEqual([...exercises.keys()].sort())
    expect([...new Set(t.exercises.map((e) => e.typeId))].sort(), 'every type is used').toEqual([...types.keys()].sort())
    for (const i of t.plan.items) {
      expect(WEEKDAYS).toContain(i.day)
      const counts = types.get(exercises.get(i.exerciseId)!.typeId)!.measures
      expect(counts).toEqual(MEASURES.filter((m) => counts.includes(m)))
      expect(Object.keys(i.target).length).toBeGreaterThan(0)
      for (const m of Object.keys(i.target)) expect(counts, i.id).toContain(m)
    }
    for (const e of t.exercises) {
      expect(e.howTo.split('\n').slice(3, 7).map((l) => l.split(': ')[0]), e.id).toEqual(['Tip', 'Avoid', 'Easier', 'Harder'])
      expect(linksOf(e)).toHaveLength(e.links?.length ?? 0)
      for (const l of e.links ?? []) expect(l.url).toMatch(/^https:\/\//)
    }
  })
  it('one exercise or type is the same in every template', () => {
    const seen = new Map<string, unknown>()
    for (const r of TEMPLATES.flatMap((t) => [...t.types, ...t.exercises])) {
      if (seen.has(r.id)) expect(r).toEqual(seen.get(r.id))
      seen.set(r.id, r)
    }
  })
  it('sore-knee', () => {
    const t = named('sore-knee')
    expect(t.whoFor).toContain('cannot train normally')
    expect(t.caution).toContain('doctor or physiotherapist')
    expect(t.caution).toContain('urgent care')
    for (const id of ['chair-squat', 'step-up', 'bird-dog', 'goblet-squat']) expect(t.exercises.map((e) => e.id), 'nothing that loads or kneels on the knee').not.toContain(id)
    for (const id of ['knee-press-towel', 'lying-leg-raise', 'seated-leg-raise']) {
      expect(t.exercises.find((e) => e.id === id)?.howTo).toContain('Stop if your knee hurts more than before')
    }
  })
  it('all of them together export and read back', () => {
    const data = TEMPLATES.reduce((d, t) => applyTemplate(d, t, NOW, 'plan-' + t.id), emptyExerciseData())
    expect(data.plans).toHaveLength(5)
    expect(new Set(data.exercises.map((e) => e.id)).size).toBe(data.exercises.length)
    expect(parseJson(exportJson(data))).toEqual(data)
  })
})
