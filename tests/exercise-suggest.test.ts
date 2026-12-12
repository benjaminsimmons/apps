import { describe, expect, it } from 'vitest'
import { emptyExerciseData } from '../src/exercise/types.ts'
import { parseSuggestReply, SUGGEST_MAX, suggestPrompt } from '../src/exercise/suggest.ts'
import { sampleData } from './exercise-fixtures.ts'

const reply = (items: unknown): string => 'Here are some ideas:\n```json\n' + JSON.stringify(items) + '\n```'
const steps = ['Lie on your back with knees bent.', 'Press your lower back gently into the floor.', 'Hold, then relax.', 'Tip: Breathe out as you press.', 'Avoid: Holding your breath.', 'Easier: Shorter holds.', 'Harder: Lift one foot.']

describe('exercise suggest', () => {
  it('prompt', () => {
    const lines = suggestPrompt('  a safe alternative to sit-ups  ', sampleData()).split('\n')
    expect(lines[0]).toBe('Suggest exercises for an adult to do at home, with little or no equipment. Reply with only a JSON array, no other text.')
    expect(lines[1]).toContain('Give at most 5 exercises')
    expect(lines[1]).toContain('"Tip: "')
    expect(lines[2]).toBe('Only suggest exercises that are safe for the person they describe. Where a doctor or physiotherapist should be asked first, say so in "why".')
    expect(lines[3]).toBe('Their exercise types: Hold (counted in seconds); Strength (counted in reps); Walk (counted in kilometres and seconds); Weights (counted in reps and kilograms).')
    expect(lines[4]).toBe('They already have these exercises, so suggest different ones: Brisk walk, Chair squat, Dumbbell curl, Plank on the knees, Wall push-up.')
    expect(lines.slice(5)).toEqual(['What they asked for:', 'a safe alternative to sit-ups'])
    const empty = { ...emptyExerciseData(), types: sampleData().types }
    expect(suggestPrompt('x', empty).split('\n')[4]).toBe('They have no exercises saved yet.')
  })
  it('parse', () => {
    expect(parseSuggestReply('No ideas.', sampleData())).toBeNull()
    expect(parseSuggestReply('[not json', sampleData())).toBeNull()
    expect(parseSuggestReply('{"name": "Dead bug", "type": "Strength"}', sampleData())).toBeNull()
  })
  it('exercises', () => {
    const found = parseSuggestReply(reply([
      { name: '  Dead bug  ', type: 'strength', why: 'Works the deep core without bending the spine.', howTo: steps },
      { name: 'CHAIR SQUAT', type: 'Strength' },
      { name: 'dead bug', type: 'Strength' },
      { name: 'Bird dog', type: 'Yoga' },
      { name: 'Side plank', type: 'Hold', why: 42, howTo: 'Lie on your side.\nLift your hips.' },
      { name: '', type: 'Hold' }, 'a string', null,
      { name: 'x'.repeat(150), type: 'Hold' },
    ]), sampleData())
    expect(found?.map((e) => [e.name, e.typeId])).toEqual([['Dead bug', 'reps'], ['Side plank', 'hold'], ['x'.repeat(100), 'hold']])
    const many = Array.from({ length: 8 }, (_, i) => ({ name: 'Move ' + i, type: 'Hold' }))
    expect(parseSuggestReply(reply(many), sampleData())).toHaveLength(SUGGEST_MAX)
  })
  it('why-howto', () => {
    const found = parseSuggestReply(reply([
      { name: 'Dead bug', type: 'Strength', why: '  Works the deep core.  ', howTo: ['1. **Lie on your back.**', 7, '- Tip: Breathe out.'] },
      { name: 'Side plank', type: 'Hold', why: 42, howTo: 'Lie on your side.\nLift your hips.' },
      { name: 'Wall sit', type: 'Hold', why: 'y'.repeat(400), howTo: { steps: [] } },
      { name: 'Clamshell', type: 'Strength', howTo: ['UNKNOWN'] },
    ]), sampleData())
    expect(found?.[0]).toEqual({ name: 'Dead bug', typeId: 'reps', why: 'Works the deep core.', howTo: 'Lie on your back.\nTip: Breathe out.' })
    expect(found?.[1]).toMatchObject({ why: '', howTo: 'Lie on your side.\nLift your hips.' })
    expect(found?.[2]).toMatchObject({ why: 'y'.repeat(300), howTo: '' })
    expect(found?.[3].howTo).toBe('')
  })
  it('nothing', () => {
    expect(parseSuggestReply(reply([]), sampleData())).toBeNull()
    expect(parseSuggestReply(reply([{ name: 'Chair squat', type: 'Strength' }, { name: 'Bird dog', type: 'Pilates' }]), sampleData())).toBeNull()
  })
})
