import { describe, expect, it } from 'vitest'
import { AISLES, AISLE_LABELS, MenuError, PREFS_ID, RECIPE_LEVELS, RECIPE_LEVEL_LABELS, WEEK_ID, WEEK_SIZE, emptyMenu } from '../src/menu/types.ts'

describe('menu types', () => {
  it('empty', () => {
    expect(emptyMenu()).toEqual({ version: 1, meals: [], weeks: [] })
    expect(emptyMenu()).not.toBe(emptyMenu())
  })
  it('prefs', () => {
    expect(RECIPE_LEVELS).toEqual(['simple', 'normal', 'advanced'])
    expect(RECIPE_LEVEL_LABELS.simple).toBe('Simple: few ingredients and steps')
    expect(RECIPE_LEVEL_LABELS.normal).toBe('Normal: everyday home cooking')
    expect(RECIPE_LEVEL_LABELS.advanced).toBe('Advanced: more ingredients and techniques')
    expect(PREFS_ID).toBe('household')
    expect('prefs' in emptyMenu()).toBe(false)
  })
  it('error', () => {
    const e = new MenuError('x')
    expect(e.message).toBe('x')
    expect(e).toBeInstanceOf(Error)
    expect(e).toBeInstanceOf(MenuError)
  })
  it('aisles', () => {
    expect(AISLES).toEqual(['veg', 'bakery', 'meat', 'fish', 'dairy', 'pantry', 'frozen', 'other'])
    expect(AISLE_LABELS.veg).toBe('Fruit and veg')
    expect(AISLE_LABELS.dairy).toBe('Dairy and eggs')
    expect(AISLE_LABELS.frozen).toBe('Frozen')
    expect(WEEK_ID).toBe('this-week')
    expect(WEEK_SIZE).toBe(7)
  })
})
