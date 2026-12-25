import { describe, expect, it } from 'vitest'
import { clashes, currentPrefs, LIKES_MAX, NO_PREFS, prefsLines, PREFS_MAX, setPrefs, splitList, type PrefsInput } from '../src/menu/prefs.ts'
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
  it('likes', () => {
    expect(LIKES_MAX).toBe(500)
    const first = setPrefs(emptyMenu(), prefs({ avoid: ['onion'], likes: '  Low carb. Like beef, chicken, tuna and salmon. One protein and 3 veg.  ' }), NOW)
    expect(first.likes).toEqual([{ id: 'household', updatedAt: NOW.toISOString(), text: 'Low carb. Like beef, chicken, tuna and salmon. One protein and 3 veg.' }])
    expect(currentPrefs(first)).toEqual({ avoid: ['onion'], allergies: [], level: 'normal', likes: 'Low carb. Like beef, chicken, tuna and salmon. One protein and 3 veg.' })
    expect(setPrefs(emptyMenu(), prefs({ likes: 'x'.repeat(600) }), NOW).likes?.[0].text).toHaveLength(LIKES_MAX)
    expect('likes' in setPrefs(emptyMenu(), prefs(), NOW), 'no likes given: no record').toBe(false)
    expect('likes' in setPrefs(emptyMenu(), prefs({ likes: '  ' }), NOW), 'blank and nothing saved before: no record').toBe(false)
  })
  it('likes-own-time', () => {
    const later = new Date(NOW.getTime() + 60_000)
    const first = setPrefs(emptyMenu(), prefs({ avoid: ['onion'], likes: 'keto' }), NOW)
    const onlyLikes = setPrefs(first, prefs({ avoid: ['onion'], likes: 'keto, salmon' }), later)
    expect(onlyLikes.likes?.[0]).toEqual({ id: 'household', updatedAt: later.toISOString(), text: 'keto, salmon' })
    expect(onlyLikes.prefs, 'the allergies and avoid list keep their own time').toBe(first.prefs)
    const onlyAvoid = setPrefs(first, prefs({ avoid: ['garlic'], likes: 'keto' }), later)
    expect(onlyAvoid.likes).toBe(first.likes)
    expect(onlyAvoid.prefs?.[0].updatedAt).toBe(later.toISOString())
    const cleared = setPrefs(first, prefs({ avoid: ['onion'], likes: '' }), later)
    expect(cleared.likes?.[0]).toEqual({ id: 'household', updatedAt: later.toISOString(), text: '' })
    expect(currentPrefs(cleared).likes).toBe('')
    expect(setPrefs(first, prefs({ avoid: ['onion'] }), later).likes, 'likes not given: left as it was').toBe(first.likes)
    const gone = { ...first, likes: first.likes?.map((l) => ({ ...l, deleted: true })) }
    expect('likes' in currentPrefs(gone)).toBe(false)
  })
  it('likes-lines', () => {
    expect(prefsLines(prefs({ allergies: ['peanuts'], avoid: ['onion'], likes: 'low carb; one protein and 3 veg' }))).toEqual([
      'Allergies in the household: peanuts. Never include these, or anything made from them.',
      'They do not eat: onion. Leave these out.',
      'Their preferences, in their own words: "low carb; one protein and 3 veg". Follow these where you can, but never against the allergies or the foods they do not eat.',
      'Recipes should be everyday home cooking.',
    ])
    expect(prefsLines(prefs({ likes: '' }))).toEqual(['Recipes should be everyday home cooking.'])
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
