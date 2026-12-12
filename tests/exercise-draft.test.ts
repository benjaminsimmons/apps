import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { DRAFT_NAME, DRAFT_NOTHING, draftPrompt, parseDraftReply } from '../src/exercise/draft.ts'
import type { ExerciseData } from '../src/exercise/types.ts'
import { sampleData, samplePlan } from './exercise-fixtures.ts'

const reply = (value: unknown): string => '```json\n' + JSON.stringify(value) + '\n```'

describe('exercise draft', () => {
  it('imports', () => {
    const source = readFileSync(fileURLToPath(new URL('../src/exercise/draft.ts', import.meta.url)), 'utf8')
    const froms = [...source.matchAll(/ from '([^']+)'/g)].map((m) => m[1])
    expect([...new Set(froms)].sort()).toEqual(['./planItems.ts', './types.ts', './views.ts'])
    expect(DRAFT_NOTHING).toMatch(/^Gemini did not give a plan/)
  })
  it('prompt', () => {
    const d: ExerciseData = { ...sampleData(), types: sampleData().types.filter((t) => t.id !== 'walk') }
    const lines = draftPrompt('  Three short sessions a week, nothing on the floor.  ', d, null).split('\n')
    expect(lines).toEqual([
      'Help someone plan a week of exercise. Reply with only a JSON object, no other text.',
      'Use this shape: {"name": a short plan name, "items": [{"day": one of mon, tue, wed, thu, fri, sat, sun, "exercise": an exercise id from the list below, "sets": a whole number from 1 to 20, "target": {a measure the exercise counts: a number above 0}}]}.',
      'Use only these exercises. Each line is the id, the name, and what it counts:',
      'squat: Chair squat (reps)',
      'curl: Dumbbell curl (reps, kilograms)',
      'plank: Plank on the knees (seconds)',
      'pushup: Wall push-up (reps)',
      'What they asked for:',
      'Three short sessions a week, nothing on the floor.',
    ])
    const base = samplePlan({ items: [samplePlan().items[0]] })
    const withBase = draftPrompt('Make it easier', sampleData(), base).split('\n')
    expect(withBase.slice(-4)).toEqual([
      'The plan to change:',
      '{"name":"Gentle start","items":[{"day":"mon","exercise":"squat","sets":2,"target":{"reps":10}}]}',
      'What they asked for:',
      'Make it easier',
    ])
  })
  it('find-json', () => {
    const d = sampleData()
    const one = { name: 'Easy', items: [{ day: 'mon', exercise: 'squat', sets: 2, target: { reps: 8 } }] }
    expect(parseDraftReply('Here you go: ' + reply(one) + ' Enjoy!', d)).toEqual({ name: 'Easy', items: [{ day: 'mon', exerciseId: 'squat', sets: 2, target: { reps: 8 } }], skipped: 0 })
    expect(parseDraftReply('No plan today.', d)).toBeNull()
    expect(parseDraftReply('{not json}', d)).toBeNull()
    expect(parseDraftReply('[' + JSON.stringify(one) + ']', d)?.items).toHaveLength(1)
    expect(parseDraftReply(JSON.stringify({ name: 'x', items: 'mon squat' }), d)).toBeNull()
    expect(parseDraftReply(JSON.stringify({ name: 'x' }), d)).toBeNull()
  })
  it('items', () => {
    const d = sampleData()
    const r = parseDraftReply(reply({ name: 'Mixed', items: [
      { day: 'tue', exercise: 'pushup', sets: 3, target: { reps: 10 } },
      { day: 'Tuesday', exercise: 'pushup', sets: 3 },
      { day: 'wed', exercise: 'burpee', sets: 3 },
      { day: 'wed', exercise: 'squat', sets: 0 },
      { day: 'wed', exercise: 'squat', sets: 2.5 },
      { day: 'wed', exercise: 'squat', sets: 21 },
      null,
      'thu squat',
      { day: 'thu', exercise: 'plank', sets: 1 },
    ] }), d)
    expect(r?.items).toEqual([
      { day: 'tue', exerciseId: 'pushup', sets: 3, target: { reps: 10 } },
      { day: 'thu', exerciseId: 'plank', sets: 1, target: {} },
    ])
    expect(r?.skipped).toBe(7)
  })
  it('target', () => {
    const d = sampleData()
    const r = parseDraftReply(reply({ name: 'T', items: [
      { day: 'mon', exercise: 'curl', sets: 2, target: { kilograms: 4, reps: 12, seconds: 30 } },
      { day: 'mon', exercise: 'curl', sets: 2, target: { reps: 0, kilograms: '5' } },
      { day: 'mon', exercise: 'curl', sets: 2, target: [8] },
      { day: 'mon', exercise: 'curl', sets: 2, target: null },
    ] }), d)
    expect(r?.items.map((i) => i.target)).toEqual([{ reps: 12, kilograms: 4 }, {}, {}, {}])
    expect(Object.keys(r?.items[0].target ?? {})).toEqual(['reps', 'kilograms'])
    expect(r?.skipped).toBe(0)
  })
  it('name', () => {
    const d = sampleData()
    const items = [{ day: 'mon', exercise: 'squat', sets: 1 }]
    expect(parseDraftReply(reply({ name: '  Gentle week ', items }), d)?.name).toBe('Gentle week')
    expect(parseDraftReply(reply({ name: '   ', items }), d)?.name).toBe(DRAFT_NAME)
    expect(parseDraftReply(reply({ name: 7, items }), d)?.name).toBe(DRAFT_NAME)
    expect(parseDraftReply(reply({ items }), d)?.name).toBe('Plan from Gemini')
    expect(parseDraftReply(reply({ name: 'n'.repeat(150), items }), d)?.name).toHaveLength(100)
  })
  it('empty', () => {
    const d = sampleData()
    expect(parseDraftReply(reply({ name: 'x', items: [] }), d)).toBeNull()
    expect(parseDraftReply(reply({ name: 'x', items: [{ day: 'mon', exercise: 'burpee', sets: 2 }] }), d)).toBeNull()
  })
  it('no-any', () => {
    const source = readFileSync(fileURLToPath(new URL('../src/exercise/draft.ts', import.meta.url)), 'utf8')
    expect(source).not.toMatch(/:\s*any\b|<any>|\bas any\b/)
    expect(source).toContain('WEEKDAYS.find(')
  })
})
