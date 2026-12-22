import { describe, expect, it } from 'vitest'
import { BAD_BACKUP, exportJson, mergeData, parseJson } from '../src/menu/transfer.ts'
import { MenuError, emptyMenu, type Prefs } from '../src/menu/types.ts'
import { NOW, sampleData, sampleMeal, sampleWeek } from './menu-fixtures.ts'

const bad = (value: unknown): void => {
  const text = typeof value === 'string' ? value : JSON.stringify(value)
  try { parseJson(text) } catch (e) {
    expect(e instanceof MenuError).toBe(true)
    expect((e as Error).message).toBe(BAD_BACKUP)
    return
  }
  throw new Error('expected BAD_BACKUP for ' + text)
}
const prefs = (over: Partial<Prefs> = {}): Prefs => ({ id: 'household', updatedAt: '2027-01-01T00:00:00.000Z', avoid: ['onion'], allergies: ['peanuts'], level: 'simple', ...over })
const good = (): Record<string, unknown> => JSON.parse(exportJson(sampleData())) as Record<string, unknown>

describe('menu transfer', () => {
  it('export', () => {
    expect(exportJson(sampleData())).toBe(JSON.stringify(sampleData(), null, 2))
  })
  it('parse', () => {
    expect(parseJson(exportJson(emptyMenu()))).toEqual(emptyMenu())
    const withExtra = { ...good(), note: 'ignored' }
    expect(parseJson(JSON.stringify(withExtra))).toEqual(sampleData())
  })
  it('parse-check', () => {
    bad('junk')
    bad(null)
    bad([])
    bad({ ...good(), version: 2 })
    bad({ ...good(), meals: {} })
    bad({ version: 1, meals: [] })
    const meal = sampleData().meals[0]
    bad({ ...good(), meals: [{ ...meal, name: 5 }] })
    bad({ ...good(), meals: [{ ...meal, ingredients: null }] })
    bad({ ...good(), meals: [{ ...meal, ingredients: [{ ...meal.ingredients[0], aisle: 'garden' }] }] })
    bad({ ...good(), meals: [{ ...meal, ingredients: [{ ...meal.ingredients[0], shop: null }] }] })
    bad({ ...good(), meals: [{ ...meal, ingredients: [null] }] })
    bad({ ...good(), meals: [{ ...meal, deleted: 'yes' }] })
    const week = sampleWeek()
    bad({ ...good(), weeks: [{ ...week, mealIds: [1] }] })
    bad({ ...good(), weeks: [{ ...week, bestBefore: null }] })
    bad({ ...good(), weeks: [{ ...week, bestBefore: ['2027-01-01'] }] })
    bad({ ...good(), weeks: [{ ...week, bestBefore: { mince: 1 } }] })
    bad({ ...good(), weeks: [{ ...week, byHand: 'no' }] })
    bad({ ...good(), weeks: [{ ...week, start: undefined }] })
    expect(parseJson(JSON.stringify({ ...good(), weeks: [{ ...week, bestBefore: { 'beef mince': '2027-01-06' }, deleted: true }] })).weeks[0].deleted).toBe(true)
  })
  it('no-any', () => {
    expect(parseJson(exportJson(sampleData())).meals[0].ingredients[0].aisle).toBe('meat')
  })
  it('round-trip', () => {
    const d = sampleData()
    d.weeks = [sampleWeek({ bestBefore: { 'beef mince': '2027-01-06' }, byHand: true })]
    expect(parseJson(exportJson(d))).toEqual(d)
  })
  it('prefs', () => {
    expect('prefs' in parseJson(exportJson(sampleData()))).toBe(false)
    const d = { ...sampleData(), prefs: [prefs()] }
    expect(parseJson(exportJson(d))).toEqual(d)
    for (const wrong of [{ level: 'expert' }, { avoid: 'onion' }, { allergies: [1] }, { id: 7 }, { updatedAt: null }]) bad({ ...good(), prefs: [{ ...prefs(), ...wrong }] })
    bad({ ...good(), prefs: 'none' })
    const later = prefs({ updatedAt: NOW.toISOString(), avoid: ['garlic'] })
    expect(mergeData({ ...sampleData(), prefs: [prefs()] }, { ...sampleData(), prefs: [later] }).prefs).toEqual([later])
    expect(mergeData(sampleData(), { ...sampleData(), prefs: [later] }).prefs).toEqual([later])
    expect('prefs' in mergeData(sampleData(), sampleData())).toBe(false)
  })
  it('likes', () => {
    const likes = (over: Record<string, unknown> = {}) => ({ id: 'household', updatedAt: '2027-01-01T00:00:00.000Z', text: 'low carb', ...over })
    expect('likes' in parseJson(exportJson(sampleData()))).toBe(false)
    const d = { ...sampleData(), likes: [likes()] }
    expect(parseJson(exportJson(d))).toEqual(d)
    for (const wrong of [{ text: 5 }, { text: undefined }, { id: 7 }, { updatedAt: null }]) bad({ ...good(), likes: [{ ...likes(), ...wrong }] })
    bad({ ...good(), likes: 'none' })
    const later = likes({ updatedAt: NOW.toISOString(), text: 'keto' })
    const merged = mergeData({ ...sampleData(), prefs: [prefs({ updatedAt: NOW.toISOString() })], likes: [likes()] }, { ...sampleData(), prefs: [prefs()], likes: [later] })
    expect(merged.likes, 'the newer preferences text wins').toEqual([later])
    expect(merged.prefs, 'on its own: the newer avoid list wins too').toEqual([prefs({ updatedAt: NOW.toISOString() })])
    expect('likes' in mergeData(sampleData(), sampleData())).toBe(false)
  })
  it('merge', () => {
    const mine = sampleData()
    const theirs = sampleData()
    theirs.meals = [sampleMeal('spag', 'Spag bol', [], { updatedAt: NOW.toISOString() }), sampleMeal('new', 'Tacos', [])]
    theirs.weeks = [sampleWeek({ mealIds: ['new'], updatedAt: NOW.toISOString() })]
    const r = mergeData(mine, theirs)
    expect(r.version).toBe(1)
    expect(r.meals.map((m) => m.name)).toEqual(['Spag bol', 'Chicken stir-fry', 'Chicken salad', 'Fish and chips', 'Homemade pizza', 'Tacos'])
    expect(r.weeks).toEqual([sampleWeek({ mealIds: ['new'], updatedAt: NOW.toISOString() })])
  })
  it('optional-fields', () => {
    const data = sampleData()
    data.meals[0] = { ...data.meals[0], recipe: 'Brown the mince.\nAdd the sauce.', serves: 4, minutes: 40, tags: ['family', 'quick'] }
    expect(parseJson(exportJson(data))).toEqual(data)
    const withMeal = (extra: Record<string, unknown>) => { const g = good(); (g.meals as Record<string, unknown>[])[0] = { ...(g.meals as Record<string, unknown>[])[0], ...extra }; return g }
    bad(withMeal({ recipe: 5 }))
    bad(withMeal({ serves: 0 }))
    bad(withMeal({ serves: 2.5 }))
    bad(withMeal({ minutes: '40' }))
    bad(withMeal({ tags: 'quick' }))
    bad(withMeal({ tags: [1] }))
    data.meals[1] = { ...data.meals[1], favourite: true }
    expect(parseJson(exportJson(data))).toEqual(data)
    bad(withMeal({ favourite: 'yes' }))
  })
  it('extras', () => {
    const milk = { id: 'e1', updatedAt: '2027-01-01T00:00:00.000Z', name: 'Milk', shop: 'ALDI', aisle: 'dairy' as const }
    expect('extras' in parseJson(exportJson(sampleData()))).toBe(false)
    const d = { ...sampleData(), extras: [milk], weeks: [sampleWeek({ have: ['rice'], extras: ['e1'] })] }
    expect(parseJson(exportJson(d))).toEqual(d)
    for (const wrong of [{ aisle: 'garden' }, { name: 3 }, { shop: null }, { id: 7 }]) bad({ ...good(), extras: [{ ...milk, ...wrong }] })
    bad({ ...good(), extras: 'milk' })
    bad({ ...good(), weeks: [{ ...sampleWeek(), have: 'rice' }] })
    bad({ ...good(), weeks: [{ ...sampleWeek(), extras: [1] }] })
    const later = { ...milk, updatedAt: NOW.toISOString(), name: 'Oat milk' }
    expect(mergeData({ ...sampleData(), extras: [milk] }, { ...sampleData(), extras: [later] }).extras).toEqual([later])
    expect(mergeData(sampleData(), { ...sampleData(), extras: [later] }).extras).toEqual([later])
    expect('extras' in mergeData(sampleData(), sampleData())).toBe(false)
  })
  it('shops', () => {
    const aldi = { id: 's1', updatedAt: '2027-01-01T00:00:00.000Z', name: 'ALDI', order: 0 }
    expect('shops' in parseJson(exportJson(sampleData()))).toBe(false)
    const d = { ...sampleData(), shops: [aldi, { ...aldi, id: 's2', name: 'Gone', order: 1, deleted: true }] }
    expect(parseJson(exportJson(d))).toEqual(d)
    for (const wrong of [{ name: 3 }, { order: '1' }, { order: 1.5 }, { id: 7 }]) bad({ ...good(), shops: [{ ...aldi, ...wrong }] })
    bad({ ...good(), shops: 'ALDI' })
    const later = { ...aldi, updatedAt: NOW.toISOString(), name: 'Aldi' }
    expect(mergeData({ ...sampleData(), shops: [aldi] }, { ...sampleData(), shops: [later] }).shops).toEqual([later])
    expect(mergeData(sampleData(), { ...sampleData(), shops: [later] }).shops).toEqual([later])
    expect('shops' in mergeData(sampleData(), sampleData())).toBe(false)
  })
  it('pages', () => {
    const page = { id: 'pg1', updatedAt: '2027-01-01T00:00:00.000Z', name: 'My chart', html: '<html></html>', savedOn: '2027-01-01' }
    expect('pages' in parseJson(exportJson(sampleData()))).toBe(false)
    const d = { ...sampleData(), pages: [page, { ...page, id: 'pg2', deleted: true }] }
    expect(parseJson(exportJson(d))).toEqual(d)
    for (const wrong of [{ html: 3 }, { name: null }, { savedOn: 1 }, { deleted: 'yes' }]) bad({ ...good(), pages: [{ ...page, ...wrong }] })
    bad({ ...good(), pages: 'my chart' })
    const later = { ...page, updatedAt: NOW.toISOString(), name: 'Renamed' }
    expect(mergeData({ ...sampleData(), pages: [page] }, { ...sampleData(), pages: [later] }).pages).toEqual([later])
    expect(mergeData(sampleData(), { ...sampleData(), pages: [page] }).pages).toEqual([page])
    expect('pages' in mergeData(sampleData(), sampleData())).toBe(false)
  })
})
