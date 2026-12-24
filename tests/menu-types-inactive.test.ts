import { describe, expect, it } from 'vitest'
import type { Meal } from '../src/menu/types.ts'
import { sampleMeal } from './menu-fixtures.ts'

describe('menu types: inactive meals', () => {
  it('inactive', () => {
    const resting: Meal = sampleMeal('m1', 'Leek soup', [], { inactive: true })
    expect(resting.inactive).toBe(true)
    expect('inactive' in sampleMeal('m2', 'Lamb stew', [])).toBe(false)
  })
})
