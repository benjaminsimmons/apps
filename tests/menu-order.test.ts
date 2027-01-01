import { describe, expect, it } from 'vitest'
import { mealUseBy, orderByBestBefore } from '../src/menu/order.ts'
import type { Meal } from '../src/menu/types.ts'
import { checkAll, sampleMeals } from './menu-fixtures.ts'

const meals = checkAll(sampleMeals())
const byId = (id: string): Meal => meals.find((m) => m.id === id) as Meal
const DATES: Record<string, string> = {
  'chicken thigh': '2027-01-05', 'beef mince': '2027-01-06', 'cos lettuce': '2027-01-05', 'frozen fish fillet': '2027-06-01',
}

describe('menu order', () => {
  it('use-by', () => {
    expect(mealUseBy(byId('salad'), { 'chicken thigh': '2027-01-05', 'cos lettuce': '2027-01-07' })).toBe('2027-01-05')
    expect(mealUseBy(byId('salad'), { 'cherry tomato': '2027-01-04', 'cos lettuce': '2027-01-07' })).toBe('2027-01-04')
    expect(mealUseBy(byId('pizza'), DATES)).toBeNull()
    expect(mealUseBy(byId('spag'), {})).toBeNull()
  })
  it('order', () => {
    expect(orderByBestBefore(meals, ['spag', 'stirfry', 'salad', 'fish'], DATES)).toEqual(['stirfry', 'salad', 'spag', 'fish'])
    expect(orderByBestBefore(meals, ['pizza', 'fish', 'spag'], DATES)).toEqual(['spag', 'fish', 'pizza'])
    expect(orderByBestBefore(meals, ['gone', 'fish'], DATES)).toEqual(['fish', 'gone'])
  })
  it('stable', () => {
    expect(orderByBestBefore(meals, ['salad', 'stirfry'], DATES)).toEqual(['salad', 'stirfry'])
    expect(orderByBestBefore(meals, ['pizza', 'gone', 'stirfry'], DATES)).toEqual(['stirfry', 'pizza', 'gone'])
    expect(orderByBestBefore(meals, ['spag', 'pizza', 'fish'], {})).toEqual(['spag', 'pizza', 'fish'])
  })
  it('same-ids', () => {
    const ids = ['fish', 'spag', 'stirfry']
    const r = orderByBestBefore(meals, ids, DATES)
    expect([...r].sort()).toEqual([...ids].sort())
    expect(ids).toEqual(['fish', 'spag', 'stirfry'])
  })
})
