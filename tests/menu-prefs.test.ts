import { describe, expect, it } from 'vitest'
import { clashes, currentPrefs, NO_PREFS, prefsLines, PREFS_MAX, setPrefs, splitList, type PrefsInput } from '../src/menu/prefs.ts'
import { emptyMenu } from '../src/menu/types.ts'
import { NOW } from './menu-fixtures.ts'

const meal = (name: string, ...ingredients: string[]) => ({ name, ingredients: ingredients.map((n) => ({ name: n })) })
const prefs = (over: Partial<PrefsInput> = {}): PrefsInput => ({ avoid: [], allergies: [], level: 'normal', ...over })

describe('menu prefs', () => {
  it('current', () => {
    expect(currentPrefs(emptyMenu())).toEqual(NO_PREFS)
    expect(NO_PREFS).toEqual({ avoid: [], allergies: [], level: 'normal' })
    const saved = setPrefs(emptyMenu(), prefs({ avoid: ['onion'], level: 'simple' }), NOW)
    expect(currentPrefs(saved)).toEqual({ avoid: ['onion'], allergies: [], level: 'simple' })
    const gone = { ...saved, prefs: saved.prefs?.map((p) => ({ ...p, deleted: true })) }
    expect(currentPrefs(gone)).toEqual(NO_PREFS)
  })
  it('split', () => {
    expect(splitList(' lactose free, no onion ;garlic\n\npeanuts ,, ')).toEqual(['lactose free', 'no onion', 'garlic', 'peanuts'])
    expect(splitList('  ')).toEqual([])
  })
  it('set', () => {
    const before = emptyMenu()
    const after = setPrefs(before, prefs({ avoid: [' Onion ', 'onion', '', 'x'.repeat(80)], allergies: ['Peanuts'], level: 'advanced' }), NOW)
    expect(after.prefs).toEqual([{ id: 'household', updatedAt: NOW.toISOString(), avoid: ['Onion', 'x'.repeat(60)], allergies: ['Peanuts'], level: 'advanced' }])
    expect('prefs' in before).toBe(false)
    const many = Array.from({ length: 40 }, (_, i) => 'food ' + i)
    expect(setPrefs(before, prefs({ avoid: many }), NOW).prefs?.[0].avoid).toHaveLength(PREFS_MAX)
  })
  it('lines', () => {
    expect(prefsLines(prefs())).toEqual(['Recipes should be everyday home cooking.'])
    expect(prefsLines(prefs({ avoid: ['lactose free', 'no onion'], allergies: ['peanuts'], level: 'simple' }))).toEqual([
      'Allergies in the household: peanuts. Never include these, or anything made from them.',
      'They do not eat: lactose free, no onion. Leave these out.',
      'Keep recipes simple: few ingredients and few steps.',
    ])
    expect(prefsLines(prefs({ level: 'advanced' }))).toEqual(['Recipes can be more involved, with more ingredients and techniques.'])
  })
  it('clashes', () => {
    const p = prefs({ avoid: ['lactose free', 'no onion', 'garlic', 'Tomatoes'], allergies: ['peanuts', 'nuts'] })
    expect(clashes(meal('Satay chicken', 'Chicken thighs', 'Peanut butter', 'Garlic cloves', 'Milk'), p)).toEqual(['peanuts', 'nuts', 'lactose free', 'garlic'])
    expect(clashes(meal('Leek soup', 'Leeks', 'Stock'), p)).toEqual(['no onion'])
    expect(clashes(meal('Pasta', 'Tomato passata', 'Spring onions'), p)).toEqual(['no onion', 'Tomatoes'])
    expect(clashes(meal('Spiced cake', 'Nutmeg', 'Coconut', 'Self-raising flour'), p)).toEqual([])
    expect(clashes(meal('Cheese toastie', 'Bread', 'Cheddar'), prefs({ avoid: ['gluten free', 'dairy'] }))).toEqual(['gluten free', 'dairy'])
    expect(clashes(meal('Omelette', 'Eggs'), prefs({ allergies: ['egg'] }))).toEqual(['egg'])
    expect(clashes(meal('Anything', 'Rice'), prefs({ avoid: ['  ', 'no '] }))).toEqual([])
  })
})
