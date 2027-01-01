import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { MenuError, type Meal, type MenuData } from '../src/menu/types.ts'
import { currentWeek } from '../src/menu/currentWeek.ts'
import { weekFull } from '../src/menu/week.ts'
import { ALL_PICKED, fillWeek, isVegetarian, mixLine, pickVaried, proteinOf } from '../src/menu/variety.ts'
import { NOW, ing, sampleData, sampleMeal, sampleMeals } from './menu-fixtures.ts'

const fails = (f: () => unknown, message: string): void => {
  try { f() } catch (e) {
    expect(e instanceof MenuError).toBe(true)
    expect((e as Error).message).toBe(message)
    return
  }
  throw new Error('expected a MenuError: ' + message)
}

const meal = (id: string, names: string[], over: Partial<Meal> = {}): Meal =>
  sampleMeal(id, id, names.map((n, i) => ing(id + i, n, '', '', 'other')), over)

/** Twelve made-up meals: four chicken, two beef, one pork, one salmon, three vegetarian, one with no ingredients. */
const MANY: Meal[] = [
  meal('c1', ['Chicken thighs', 'Rice']), meal('c2', ['Chicken breast']), meal('c3', ['Chicken wings']), meal('c4', ['Chicken mince']),
  meal('b1', ['Beef mince', 'Pasta']), meal('b2', ['Beef strips']),
  meal('p1', ['Pork chops']), meal('s1', ['Salmon fillets']),
  meal('v1', ['Lentils', 'Carrot']), meal('v2', ['Tofu', 'Bok choy']), meal('v3', ['Pasta', 'Pesto'], { tags: ['Vegetarian'] }),
  meal('x1', []),
]

describe('menu variety', () => {
  it('imports', () => {
    const source = readFileSync(fileURLToPath(new URL('../src/menu/variety.ts', import.meta.url)), 'utf8')
    const imports = source.split('\n').filter((l) => l.startsWith('import ') && !l.startsWith('import type '))
    expect(imports).toEqual([
      "import { live } from '../shared/records.ts'",
      "import { todayString } from '../shared/dates.ts'",
      "import { MenuError, WEEK_SIZE } from './types.ts'",
      "import { currentWeek } from './currentWeek.ts'",
      "import { addToDays, newWeek, putWeek, slotDays, slotMeals, weekFull } from './week.ts'",
      "import { isActive } from './active.ts'",
      "import { seasonOf, suits } from './season.ts'",
      "import { goodFor, mealLimit, planSize, plannedSlots, sizeDays } from './slots.ts'",
      "import { withIds } from './weekLists.ts'",
    ])
  })
  it('protein', () => {
    expect(proteinOf(meal('a', ['Beef mince']))).toBe('beef')
    expect(proteinOf(meal('a', ['Rice', 'Chicken thighs']))).toBe('chicken')
    expect(proteinOf(meal('a', ['Tinned tuna']))).toBe('fish')
    expect(proteinOf(meal('a', ['Frozen fish fillets']))).toBe('fish')
    expect(proteinOf(meal('a', ['Prawns']))).toBe('seafood')
    expect(proteinOf(meal('a', ['Bacon']))).toBe('pork')
    expect(proteinOf(meal('a', ['Lamb shanks']))).toBe('lamb')
    expect(proteinOf(sampleMeal('a', 'Chicken curry', []))).toBe('chicken')
    expect(proteinOf(meal('a', ['Pasta', 'Cheese']))).toBeNull()
  })
  it('protein-aisle', () => {
    expect(proteinOf(sampleMeal('a', 'Stew', [ing('i', 'Kangaroo fillets', '', '', 'meat')]))).toBe('meat')
    expect(proteinOf(sampleMeal('a', 'Bake', [ing('i', 'Barramundi', '', '', 'fish')]))).toBe('fish')
  })
  it('protein-whole-words', () => {
    expect(proteinOf(meal('a', ['Hamburger buns']))).toBeNull()
  })
  it('vegetarian', () => {
    expect(isVegetarian(meal('a', ['Lentils']))).toBe(true)
    expect(isVegetarian(meal('a', ['Pasta'], { tags: ['vegan'] }))).toBe(true)
    expect(isVegetarian(meal('a', ['Pasta', 'Cheese']))).toBe(true)
    expect(isVegetarian(meal('a', ['Beef mince']))).toBe(false)
    expect(isVegetarian(meal('a', []))).toBe(false)
    expect(isVegetarian(meal('a', ['Chicken thighs'], { tags: ['Vegetarian'] }))).toBe(true)
  })
  it('varied', () => {
    const ids = pickVaried(MANY, [])
    expect(ids).toHaveLength(7)
    const picked = ids.map((id) => MANY.find((m) => m.id === id) as Meal)
    expect(picked.filter(isVegetarian)).toHaveLength(2)
    const proteins = picked.map(proteinOf).filter((p) => p !== null)
    expect(new Set(proteins).size).toBe(proteins.length)
  })
  it('varied-order', () => {
    expect(pickVaried(MANY, [])).toEqual(['v1', 'v2', 'c1', 'b1', 'p1', 's1', 'x1'])
  })
  it('keeps-picked', () => {
    const ids = pickVaried(MANY, ['c1', 'c2'])
    expect(ids).toHaveLength(5)
    expect(ids).not.toContain('c1')
    expect(ids).not.toContain('c3')
    expect(ids.filter((id) => id.startsWith('v'))).toHaveLength(2)
  })
  it('favourite-wins-tie', () => {
    const meals = MANY.map((m) => (m.id === 'c3' ? { ...m, favourite: true } : m))
    const ids = pickVaried(meals, [])
    expect(ids).toContain('c3')
    expect(ids).not.toContain('c1')
  })
  it('few-meals', () => {
    expect(pickVaried(MANY.slice(0, 3), [])).toEqual(['c1', 'c2', 'c3'])
    expect(pickVaried(MANY.slice(0, 3), ['c1', 'c2', 'c3'])).toEqual([])
  })
  it('skips-deleted', () => {
    const meals = MANY.map((m) => (m.id === 'c1' ? { ...m, deleted: true } : m))
    expect(pickVaried(meals, [])).not.toContain('c1')
  })
  it('skips-inactive', () => {
    const meals = MANY.map((m) => (m.id === 'c1' || m.id === 'v1' ? { ...m, inactive: true } : m))
    const ids = pickVaried(meals, [])
    expect(ids).not.toContain('c1')
    expect(ids).not.toContain('v1')
    expect(pickVaried(meals, ['c1']), 'an inactive meal already picked still counts as chicken').toEqual(['v2', 'v3', 'b1', 'p1', 's1', 'x1'])
    const resting = MANY.slice(0, 3).map((m) => ({ ...m, inactive: true }))
    expect(pickVaried(resting, [])).toEqual([])
    fails(() => fillWeek({ version: 1, meals: resting, weeks: [] }, NOW), ALL_PICKED)
  })
  it('fill', () => {
    const data: MenuData = { version: 1, meals: MANY, weeks: [] }
    const after = fillWeek(data, NOW)
    const week = currentWeek(after)
    expect(week?.mealIds).toEqual(['v1', 'v2', 'c1', 'b1', 'p1', 's1', 'x1'])
    expect(week?.start).toBe('2027-01-03')
    expect(week?.updatedAt).toBe(NOW.toISOString())
    expect(data.weeks).toEqual([])
  })
  it('fill-keeps', () => {
    const data = sampleData()
    const after = fillWeek(data, NOW)
    const week = currentWeek(after)
    expect(week?.mealIds.slice(0, 4)).toEqual(['spag', 'stirfry', 'salad', 'fish'])
    expect(week?.mealIds).toEqual(['spag', 'stirfry', 'salad', 'fish', 'pizza'])
    expect(week?.updatedAt).toBe(NOW.toISOString())
    expect(week?.start).toBe('2027-01-04')
  })
  it('fill-refused', () => {
    const full = { ...sampleData(), meals: MANY, weeks: [{ ...sampleData().weeks[0], mealIds: MANY.slice(0, 7).map((m) => m.id) }] }
    fails(() => fillWeek(full, NOW), weekFull(7))
    const all = sampleData()
    all.weeks[0].mealIds = sampleMeals().map((m) => m.id)
    fails(() => fillWeek(all, NOW), ALL_PICKED)
    fails(() => fillWeek({ version: 1, meals: [], weeks: [] }, NOW), ALL_PICKED)
  })
  it('mix', () => {
    expect(mixLine(MANY.slice(0, 7))).toBe('Main proteins: chicken 4, beef 2, pork 1.')
    expect(mixLine([MANY[0], MANY[8], MANY[9], MANY[11]])).toBe('Main proteins: chicken 1, vegetarian 2, other 1.')
    expect(mixLine([])).toBe('')
  })
})
