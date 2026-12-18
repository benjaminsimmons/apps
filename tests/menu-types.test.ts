import { describe, expect, it } from 'vitest'
import { AISLES, AISLE_LABELS, MenuError, PREFS_ID, RECIPE_LEVELS, RECIPE_LEVEL_LABELS, WEEK_ID, WEEK_SIZE, emptyMenu, type Extra, type MenuData } from '../src/menu/types.ts'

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
  it('extras', () => {
    const extra: Extra = { id: 'e1', updatedAt: '2027-01-01T00:00:00.000Z', name: 'Milk', shop: 'ALDI', aisle: 'dairy' }
    const data: MenuData = { ...emptyMenu(), extras: [extra] }
    data.weeks.push({ id: 'this-week', start: '2027-01-04', mealIds: [], bestBefore: {}, byHand: false, updatedAt: extra.updatedAt, have: ['milk'], extras: ['e1'] })
    expect(data.extras?.[0].name).toBe('Milk')
    expect('extras' in emptyMenu()).toBe(false)
  })
  it('pages', () => {
    const data: MenuData = { ...emptyMenu(), pages: [{ id: 'pg1', updatedAt: '2027-01-01T00:00:00.000Z', name: 'My chart', html: '<html></html>', savedOn: '2027-01-01' }] }
    expect(data.pages?.[0].name).toBe('My chart')
    expect('pages' in emptyMenu()).toBe(false)
  })
})
