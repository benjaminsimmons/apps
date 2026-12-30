import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { MenuError, type Meal, type MenuData } from '../src/menu/types.ts'
import { NO_MEAL } from '../src/menu/meals.ts'
import { NONE_TICKED, deleteMeals, setActive } from '../src/menu/manyMeals.ts'
import { NOW, sampleData } from './menu-fixtures.ts'

const meal = (d: MenuData, id: string): Meal | undefined => d.meals.find((m) => m.id === id)
const at = NOW.toISOString()
const LATER = new Date('2027-01-05T09:00:00.000Z')

describe('menu manyMeals', () => {
  it('imports', () => {
    const source = readFileSync(fileURLToPath(new URL('../src/menu/manyMeals.ts', import.meta.url)), 'utf8')
    const imports = source.split('\n').filter((l) => l.startsWith('import ') && !l.startsWith('import type '))
    expect(imports).toEqual([
      "import { touch } from '../shared/records.ts'",
      "import { MenuError } from './types.ts'",
      "import { NO_MEAL, deleteMeal } from './meals.ts'",
      "import { currentWeek } from './week.ts'",
      "import { isActive } from './active.ts'",
      "import { changeLists, isPicked } from './weekLists.ts'",
    ])
  })
  it('none-ticked', () => {
    expect(NONE_TICKED).toBe('Tick at least one meal first.')
    expect(() => deleteMeals(sampleData(), [], NOW)).toThrow(MenuError)
    expect(() => deleteMeals(sampleData(), [], NOW)).toThrow(NONE_TICKED)
    expect(() => setActive(sampleData(), [], false, NOW)).toThrow(NONE_TICKED)
  })
  it('check-all', () => {
    const data = sampleData()
    const gone: MenuData = { ...data, meals: data.meals.map((m) => (m.id === 'fish' ? { ...m, deleted: true } : m)) }
    const calls = [
      () => deleteMeals(gone, ['spag', 'fish'], NOW),
      () => deleteMeals(gone, ['spag', 'nope'], NOW),
      () => setActive(gone, ['spag', 'fish'], false, NOW),
      () => setActive(gone, ['nope'], true, NOW),
    ]
    for (const call of calls) {
      expect(call).toThrow(MenuError)
      expect(call).toThrow(NO_MEAL)
    }
    expect(meal(gone, 'spag')?.deleted, 'nothing changed').toBeUndefined()
  })
  it('delete-many', () => {
    const data = sampleData()
    const after = deleteMeals(data, ['spag', 'pizza', 'spag'], NOW)
    expect(meal(after, 'spag')).toMatchObject({ deleted: true, updatedAt: at })
    expect(meal(after, 'pizza')).toMatchObject({ deleted: true, updatedAt: at })
    expect(meal(after, 'fish')?.deleted).toBeUndefined()
    expect(after.weeks[0].mealIds).toEqual(['stirfry', 'salad', 'fish'])
    expect(after.weeks[0].updatedAt).toBe(at)
    expect(data.meals.every((m) => m.deleted === undefined), 'the data given is not changed').toBe(true)
    expect(data.weeks[0].mealIds).toEqual(['spag', 'stirfry', 'salad', 'fish'])
  })
  it('set-inactive', () => {
    const data = sampleData()
    const after = setActive(data, ['spag', 'pizza'], false, NOW)
    expect(meal(after, 'spag')).toMatchObject({ inactive: true, updatedAt: at })
    expect(meal(after, 'pizza')).toMatchObject({ inactive: true, updatedAt: at })
    expect(meal(after, 'fish')).toBe(meal(data, 'fish'))
    expect(after.weeks[0].mealIds).toEqual(['stirfry', 'salad', 'fish'])
    expect(after.weeks[0].updatedAt).toBe(at)
    const again = setActive(after, ['spag', 'stirfry'], false, LATER)
    expect(meal(again, 'spag'), 'already inactive: left as it is').toBe(meal(after, 'spag'))
    expect(meal(again, 'stirfry')).toMatchObject({ inactive: true, updatedAt: LATER.toISOString() })
    expect(data.meals.every((m) => !('inactive' in m)), 'the data given is not changed').toBe(true)
  })
  it('set-inactive: a meal not in the week leaves the weeks alone', () => {
    const data = sampleData()
    expect(setActive(data, ['pizza'], false, NOW).weeks).toBe(data.weeks)
  })
  it('set-active', () => {
    const data = setActive(sampleData(), ['spag', 'pizza'], false, NOW)
    const after = setActive(data, ['pizza', 'stirfry'], true, LATER)
    expect('inactive' in (meal(after, 'pizza') ?? {})).toBe(false)
    expect(meal(after, 'pizza')?.updatedAt).toBe(LATER.toISOString())
    expect(meal(after, 'stirfry')).toBe(meal(data, 'stirfry'))
    expect(meal(after, 'spag')?.inactive).toBe(true)
    expect(after.weeks).toBe(data.weeks)
  })
  it('unchanged', () => {
    const data = sampleData()
    expect(setActive(data, ['spag', 'fish'], true, NOW)).toBe(data)
  })
  it('by-id', () => {
    const data = sampleData()
    const after = setActive(data, ['salad'], false, NOW)
    expect(after.meals.map((m) => m.id)).toEqual(data.meals.map((m) => m.id))
    expect(meal(after, 'spag')).toBe(meal(data, 'spag'))
  })
})
