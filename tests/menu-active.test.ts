import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { MEAL_SHOWS, MEAL_SHOW_LABELS, isActive, showMeals } from '../src/menu/active.ts'
import type { Meal } from '../src/menu/types.ts'
import { sampleMeals } from './menu-fixtures.ts'

const meals = (): Meal[] => sampleMeals().map((m) => (m.id === 'spag' || m.id === 'fish' ? { ...m, inactive: true } : m))

describe('menu active', () => {
  it('imports', () => {
    const source = readFileSync(fileURLToPath(new URL('../src/menu/active.ts', import.meta.url)), 'utf8')
    expect(source.split('\n').filter((l) => l.startsWith('import '))).toEqual(["import type { Meal } from './types.ts'"])
  })
  it('labels', () => {
    expect(MEAL_SHOWS).toEqual(['active', 'inactive', 'all'])
    expect(MEAL_SHOW_LABELS).toEqual({ active: 'Active meals', inactive: 'Inactive meals', all: 'All meals' })
  })
  it('is-active', () => {
    const [spag, stirfry] = meals()
    expect(isActive(spag)).toBe(false)
    expect(isActive(stirfry)).toBe(true)
    expect(isActive({ ...stirfry, inactive: false })).toBe(true)
  })
  it('show', () => {
    const list = meals()
    expect(showMeals(list, 'active').map((m) => m.id)).toEqual(['stirfry', 'salad', 'pizza'])
    expect(showMeals(list, 'inactive').map((m) => m.id)).toEqual(['spag', 'fish'])
    expect(showMeals(list, 'all')).toEqual(list)
    expect(showMeals(list, 'all')).not.toBe(list)
    expect(list.map((m) => m.id)).toEqual(['spag', 'stirfry', 'salad', 'fish', 'pizza'])
  })
})
