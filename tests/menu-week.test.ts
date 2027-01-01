import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { NO_MEAL, deleteMeal } from '../src/menu/meals.ts'
import { MenuError, emptyMenu, type Meal, type MenuData, type Week } from '../src/menu/types.ts'
import { currentWeek } from '../src/menu/currentWeek.ts'
import { DATE_BAD, NO_WEEK, WEEK_DATE, weekFull, moveMeal, recordDates, sortWeek, startWeek, togglePick, weekMeals } from '../src/menu/week.ts'
import { checkAll, NOW, STAMP, sampleData, sampleMeal, sampleMeals, sampleWeek } from './menu-fixtures.ts'

const fails = (f: () => unknown, message: string): void => {
  try { f() } catch (e) {
    expect(e instanceof MenuError).toBe(true)
    expect((e as Error).message).toBe(message)
    return
  }
  throw new Error('expected a MenuError: ' + message)
}
const week = (d: MenuData): Week => currentWeek(d) as Week
const noWeek = (): MenuData => ({ version: 1, meals: sampleMeals(), weeks: [] })
const DATES = [
  { key: 'chicken thigh', date: '2027-01-05' }, { key: 'beef mince', date: '2027-01-06' },
  { key: 'cos lettuce', date: '2027-01-05' }, { key: 'frozen fish fillet', date: '2027-06-01' },
]

describe('menu week', () => {
  it('imports', () => {
    const source = readFileSync(fileURLToPath(new URL('../src/menu/week.ts', import.meta.url)), 'utf8')
    const imports = source.split('\n').filter((l) => l.startsWith('import ') && !l.startsWith('import type '))
    expect(imports).toEqual([
      "import { live, touch } from '../shared/records.ts'",
      "import { isValidDate, todayString } from '../shared/dates.ts'",
      "import { MenuError, WEEK_ID } from './types.ts'",
      "import { currentWeek } from './currentWeek.ts'",
      "import { NO_MEAL } from './meals.ts'",
      "import { orderByBestBefore } from './order.ts'",
      "import { mealLimit, planSize, plannedSlots, sizeDays } from './slots.ts'",
      "import { changeLists, idsIn, withIds } from './weekLists.ts'",
    ])
  })
  it('current', () => {
    expect(currentWeek(sampleData())?.start).toBe('2027-01-04')
    expect(currentWeek(emptyMenu())).toBeNull()
    expect(currentWeek({ ...sampleData(), weeks: [sampleWeek({ deleted: true })] })).toBeNull()
    expect(currentWeek({ ...sampleData(), weeks: [sampleWeek({ id: 'other' })] })).toBeNull()
  })
  it('week-meals', () => {
    expect(weekMeals(sampleData()).map((m: Meal) => m.id)).toEqual(['spag', 'stirfry', 'salad', 'fish'])
    const d = sampleData()
    d.meals[1] = { ...d.meals[1], deleted: true }
    d.weeks = [sampleWeek({ mealIds: ['fish', 'stirfry', 'gone', 'spag'] })]
    expect(weekMeals(d).map((m: Meal) => m.id)).toEqual(['fish', 'spag'])
    expect(weekMeals(noWeek())).toEqual([])
  })
  it('replace-week', () => {
    const d = sampleData()
    d.weeks = [sampleWeek({ id: 'old-week', deleted: true }), sampleWeek()]
    const r = togglePick(d, 'pizza', NOW)
    expect(r.weeks).toHaveLength(2)
    expect(r.weeks[0]).toEqual(d.weeks[0])
    expect(r.weeks[1].updatedAt).toBe(NOW.toISOString())
    expect(d.weeks[1].mealIds).toEqual(['spag', 'stirfry', 'salad', 'fish'])
  })
  it('start', () => {
    fails(() => startWeek(sampleData(), '11/01/2027', NOW), WEEK_DATE)
    fails(() => startWeek(sampleData(), '', NOW), WEEK_DATE)
    const fresh = { id: 'this-week', start: '2027-01-11', mealIds: [], bestBefore: {}, byHand: false, updatedAt: NOW.toISOString() }
    expect(startWeek(sampleData(), '2027-01-11', NOW).weeks).toEqual([fresh])
    expect(startWeek(noWeek(), '2027-01-11', NOW).weeks).toEqual([fresh])
    expect(startWeek({ ...sampleData(), weeks: [sampleWeek({ deleted: true })] }, '2027-01-11', NOW).weeks).toEqual([fresh])
  })
  it('toggle', () => {
    fails(() => togglePick(sampleData(), 'nope', NOW), NO_MEAL)
    fails(() => togglePick(deleteMeal(sampleData(), 'pizza', NOW), 'pizza', NOW), NO_MEAL)
    const local = new Date(2027, 0, 3, 23, 30)
    expect(togglePick(noWeek(), 'pizza', local).weeks).toEqual([
      { id: 'this-week', start: '2027-01-03', mealIds: ['pizza'], bestBefore: {}, byHand: false, updatedAt: local.toISOString() },
    ])
    expect(week(togglePick(sampleData(), 'stirfry', NOW)).mealIds).toEqual(['spag', 'salad', 'fish'])
    expect(week(togglePick(sampleData(), 'pizza', NOW)).mealIds).toEqual(['spag', 'stirfry', 'salad', 'fish', 'pizza'])
    const full = sampleData()
    full.meals.push(sampleMeal('m6', 'Six', []), sampleMeal('m7', 'Seven', []))
    full.weeks = [sampleWeek({ mealIds: ['spag', 'stirfry', 'salad', 'fish', 'pizza', 'm6', 'm7'] })]
    full.meals.push(sampleMeal('m8', 'Eight', []))
    fails(() => togglePick(full, 'm8', NOW), weekFull(7))
    expect(week(togglePick(full, 'm6', NOW)).mealIds).toHaveLength(6)
  })
  it('move', () => {
    fails(() => moveMeal(noWeek(), 'spag', 1, NOW), NO_WEEK)
    fails(() => moveMeal(sampleData(), 'pizza', 1, NOW), NO_MEAL)
    const later = moveMeal(sampleData(), 'spag', 1, NOW)
    expect(week(later)).toMatchObject({ mealIds: ['stirfry', 'spag', 'salad', 'fish'], byHand: true, updatedAt: NOW.toISOString() })
    expect(week(moveMeal(sampleData(), 'fish', -1, NOW)).mealIds).toEqual(['spag', 'stirfry', 'fish', 'salad'])
    const d = sampleData()
    expect(moveMeal(d, 'spag', -1, NOW)).toBe(d)
    expect(moveMeal(d, 'fish', 1, NOW)).toBe(d)
  })
  it('record', () => {
    fails(() => recordDates(noWeek(), DATES, NOW), NO_WEEK)
    const d = sampleData()
    fails(() => recordDates(d, [{ key: 'beef mince', date: '2027-01-06' }, { key: 'rice', date: '6 Jan' }], NOW), DATE_BAD)
    expect(week(d).bestBefore).toEqual({})
    const r = recordDates(d, [{ key: 'beef mince', date: '2027-01-06' }, { key: 'rice', date: '2027-09-01' }, { key: 'rice', date: '2027-10-01' }], NOW)
    expect(week(r).bestBefore).toEqual({ 'beef mince': '2027-01-06', rice: '2027-10-01' })
    expect(week(r).updatedAt).toBe(NOW.toISOString())
    const cleared = recordDates(r, [{ key: 'rice', date: '' }], NOW)
    expect(week(cleared).bestBefore).toEqual({ 'beef mince': '2027-01-06' })
    expect(week(r).bestBefore).toEqual({ 'beef mince': '2027-01-06', rice: '2027-10-01' })
  })
  it('record-sorts', () => {
    expect(week(recordDates(sampleData(), DATES, NOW)).mealIds).toEqual(['stirfry', 'salad', 'spag', 'fish'])
    const byHand = { ...sampleData(), weeks: [sampleWeek({ byHand: true })] }
    expect(week(recordDates(byHand, DATES, NOW))).toMatchObject({ mealIds: ['spag', 'stirfry', 'salad', 'fish'], byHand: true })
  })
  it('sort', () => {
    fails(() => sortWeek(noWeek(), NOW), NO_WEEK)
    const byHand = { ...sampleData(), meals: checkAll(sampleData().meals), weeks: [sampleWeek({ byHand: true, bestBefore: { 'beef mince': '2027-01-09', 'oven chip': '2027-01-05' } })] }
    expect(week(sortWeek(byHand, NOW))).toMatchObject({ mealIds: ['fish', 'spag', 'stirfry', 'salad'], byHand: false, updatedAt: NOW.toISOString() })
    expect(week(sortWeek(sampleData(), NOW)).updatedAt).not.toBe(STAMP)
  })
})
