import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { BODYWEIGHT_OVER_50 } from '../src/exercise/starter.ts'
import { STARTER_STAMP } from '../src/exercise/templateParts.ts'
import type { Exercise, PlanItem } from '../src/exercise/types.ts'

describe('exercise starter', () => {
  it('imports', () => {
    const source = readFileSync(fileURLToPath(new URL('../src/exercise/starter.ts', import.meta.url)), 'utf8')
    const imports = source.split('\n').filter((l) => l.startsWith('import'))
    expect(imports).toEqual([
      "import { HELD, IN_REPS, onDays, STARTER_STAMP, type Planned } from './templateParts.ts'",
      "import type { Exercise, Template } from './types.ts'",
    ])
    expect(STARTER_STAMP).toBe('2026-12-01T00:00:00.000Z')
  })
  it('template', () => {
    expect(BODYWEIGHT_OVER_50.id).toBe('bodyweight-over-50')
    expect(BODYWEIGHT_OVER_50.name).toBe('Bodyweight strength, over 50')
    expect(BODYWEIGHT_OVER_50.description).toBe('Seven gentle exercises using your own body weight, a wall, a sturdy chair and a step, three days a week. Start with one set of each if that is enough.')
  })
  it('types', () => {
    expect(BODYWEIGHT_OVER_50.types).toEqual([
      { id: 'starter-reps', name: 'Counted in reps', measures: ['reps'], updatedAt: STARTER_STAMP },
      { id: 'starter-hold', name: 'Held for seconds', measures: ['seconds'], updatedAt: STARTER_STAMP },
    ])
  })
  it('exercises', () => {
    const ex = BODYWEIGHT_OVER_50.exercises
    expect(ex.map((e: Exercise) => e.id)).toEqual(['wall-push-up', 'chair-squat', 'glute-bridge', 'bird-dog', 'calf-raise', 'step-up', 'knee-plank'])
    expect(ex.map((e: Exercise) => e.name)).toEqual(['Wall push-up', 'Chair squat', 'Glute bridge', 'Bird dog', 'Calf raise', 'Step-up', 'Plank on the knees'])
    expect(ex.map((e: Exercise) => e.typeId)).toEqual(['starter-reps', 'starter-reps', 'starter-reps', 'starter-reps', 'starter-reps', 'starter-reps', 'starter-hold'])
    for (const e of ex) {
      expect(e.updatedAt, e.id).toBe(STARTER_STAMP)
      const lines = e.howTo.split('\n')
      expect(lines, e.id).toHaveLength(7)
      expect(lines.slice(3).map((l) => l.split(': ')[0]), e.id).toEqual(['Tip', 'Avoid', 'Easier', 'Harder'])
      expect(e.howTo, e.id).not.toMatch(/^\s|\s$/)
    }
    expect(ex[1].howTo).toBe('Stand in front of a sturdy chair with your feet hip-width apart.\nSit back and down slowly until you touch the seat, keeping your knees in line with your toes.\nStand up again, without using your hands if you can.\nTip: Push your weight through your heels and keep your chest lifted.\nAvoid: Letting your knees fall in towards each other.\nEasier: Use your hands on the chair to help you stand.\nHarder: Pause just above the seat for two seconds before you sit.')
    expect(ex[6].howTo.split('\n')[2]).toBe('Hold the position, breathing normally.')
    expect(ex[6].howTo.split('\n')[5]).toBe('Easier: Do it standing, leaning your forearms on a wall.')
  })
  it('plan', () => {
    const items = BODYWEIGHT_OVER_50.plan.items
    expect(BODYWEIGHT_OVER_50.plan.name).toBe('Bodyweight strength, over 50')
    expect(items).toHaveLength(21)
    expect([...new Set(items.map((i: PlanItem) => i.day))]).toEqual(['mon', 'wed', 'fri'])
    expect(items[0]).toEqual({ id: 'mon-wall-push-up', day: 'mon', exerciseId: 'wall-push-up', sets: 2, target: { reps: 10 } })
    expect(items.slice(0, 7).map((i: PlanItem) => i.target)).toEqual([{ reps: 10 }, { reps: 10 }, { reps: 10 }, { reps: 8 }, { reps: 12 }, { reps: 8 }, { seconds: 20 }])
    expect(items[20]).toEqual({ id: 'fri-knee-plank', day: 'fri', exerciseId: 'knee-plank', sets: 2, target: { seconds: 20 } })
    expect(items[7].target).not.toBe(items[0].target)
    expect(new Set(items.map((i: PlanItem) => i.id)).size).toBe(21)
  })
})
