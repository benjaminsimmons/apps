import { describe, expect, it } from 'vitest'
import { applyBulk, bulkPrompt, describeBulk, parseBulk } from '../src/menu/bulk.ts'
import { setActive } from '../src/menu/manyMeals.ts'
import { deleteMeal } from '../src/menu/meals.ts'
import { copyForSeason } from '../src/menu/season.ts'
import { SHARE_MEALS } from '../src/menu/shareMeals.ts'
import { shoppingList } from '../src/menu/shopping.ts'
import { goodFor, plannedSlots, setGoodFor, slotsLine } from '../src/menu/slots.ts'
import { setPlanned } from './menu-fixtures.ts'
import { addSuggestedMeal, parseSuggestReply, suggestPrompt } from '../src/menu/suggest.ts'
import { exportJson, mergeData, parseJson } from '../src/menu/transfer.ts'
import { threeWay } from '../src/shared/threeWay.ts'
import { emptyMenu, type Meal, type MenuData, type Slot, type Week } from '../src/menu/types.ts'
import { fillWeek } from '../src/menu/variety.ts'
import { currentWeek } from '../src/menu/currentWeek.ts'
import { weekFull, addDay, moveMeal, recordDates, removeDay, startWeek, togglePick, weekMeals } from '../src/menu/week.ts'
import { weekDays } from '../src/menu/weekDays.ts'
import { checkAll, ing, NOW, sampleData, sampleMeal } from './menu-fixtures.ts'

const week = (d: MenuData): Week => currentWeek(d)!
const meal = (d: MenuData, id: string): Meal => d.meals.find((m) => m.id === id)!
const plan = (d: MenuData, ...slots: Slot[]) => setPlanned(d, slots, NOW)
/** Lunch and dinner planned, with soup and wraps good for lunch, and salad good for both. */
function lunches(): MenuData {
  let d: MenuData = { ...sampleData(), meals: [...sampleData().meals,
    sampleMeal('soup', 'Vegetable soup', [ing('v1', 'Carrots', '500 g', 'ALDI', 'veg'), ing('v2', 'Parsley', 'a handful', 'ALDI', 'veg'), ing('v3', 'Salt', '', 'ALDI', 'pantry')], { slots: ['lunch'] }),
    sampleMeal('wraps', 'Tuna wraps', [ing('w1', 'Wraps', '1 packet', 'ALDI', 'bakery')], { slots: ['lunch'] })] }
  d = setGoodFor(d, 'salad', ['dinner', 'lunch'], NOW)
  return plan(d, 'lunch', 'dinner')
}
const item = (d: MenuData, name: string) => shoppingList(d).flatMap((s) => s.aisles).flatMap((a) => a.items).find((i) => i.name === name)

describe('which meals to plan each day', () => {
  it('is dinner until chosen, and never nothing', () => {
    expect(plannedSlots(emptyMenu())).toEqual(['dinner'])
    expect(plannedSlots(plan(sampleData(), 'dinner', 'breakfast'))).toEqual(['breakfast', 'dinner'])
    expect(() => plan(sampleData())).toThrow('at least one')
  })
  it('a meal suits dinner until it is marked', () => {
    const d = sampleData()
    expect(goodFor(meal(d, 'spag'))).toEqual(['dinner'])
    const both = setGoodFor(d, 'spag', ['dinner', 'lunch'], NOW)
    expect(slotsLine(meal(both, 'spag'))).toBe('Lunch and dinner')
    expect('slots' in meal(setGoodFor(both, 'spag', ['dinner'], NOW), 'spag')).toBe(false)
    expect(() => setGoodFor(d, 'spag', [], NOW)).toThrow('at least one')
    expect(meal(copyForSeason(both, 'spag', 'summer', NOW, 'c', ['1', '2', '3']), 'c').slots).toEqual(['lunch', 'dinner'])
  })
})

describe('the week with more than one meal a day', () => {
  it('keeps a list for each, and one no longer planned comes back when it is ticked again', () => {
    const d = togglePick(lunches(), 'soup', NOW, 'lunch')
    expect(week(d)).toMatchObject({ lunchIds: ['soup'], mealIds: ['spag', 'stirfry', 'salad', 'fish'] })
    expect(weekMeals(d)[0].id).toBe('soup')
    const off = plan(d, 'dinner')
    expect(weekMeals(off).map((m) => m.id)).not.toContain('soup')
    expect(item(off, 'Carrots')).toBeUndefined()
    expect(weekMeals(plan(off, 'lunch', 'dinner'))[0].id).toBe('soup')
    expect('lunchIds' in week(togglePick(d, 'soup', NOW, 'lunch'))).toBe(false)
    expect('lunchIds' in week(startWeek(d, '2027-01-11', NOW))).toBe(false)
  })
  it('has a meal on more days, up to seven, and never fewer than one', () => {
    let d = togglePick(lunches(), 'soup', NOW, 'lunch')
    d = addDay(addDay(d, 'wraps', NOW, 'lunch'), 'soup', NOW, 'lunch')
    expect(week(d).lunchIds).toEqual(['soup', 'wraps', 'soup'])
    expect(week(removeDay(d, 'soup', NOW, 'lunch')).lunchIds).toEqual(['soup', 'wraps'])
    expect(removeDay(d, 'wraps', NOW, 'lunch')).toBe(d)
    for (let i = 0; i < 4; i++) d = addDay(d, 'soup', NOW, 'lunch')
    expect(() => addDay(d, 'soup', NOW, 'lunch')).toThrow(weekFull(7))
    expect(week(togglePick(d, 'soup', NOW, 'lunch')).lunchIds).toEqual(['wraps'])
  })
  it('moves only among the same meal of the day, by its place', () => {
    let d = lunches()
    for (const id of ['soup', 'wraps', 'soup']) d = addDay(d, id, NOW, 'lunch')
    const moved = week(moveMeal(d, 'soup', -1, NOW, 'lunch', 2))
    expect(moved).toMatchObject({ lunchIds: ['soup', 'soup', 'wraps'], mealIds: week(d).mealIds, byHand: true })
    expect(moveMeal(d, 'soup', 1, NOW, 'lunch', 2)).toBe(d)
    expect(() => moveMeal(d, 'soup', 1, NOW, 'lunch', 1)).toThrow()
  })
  it('sorts each by itself, and dates of a repeated meal keep every day', () => {
    let d = lunches()
    d = { ...d, meals: checkAll(d.meals) }
    for (const id of ['soup', 'wraps', 'soup']) d = addDay(d, id, NOW, 'lunch')
    d = recordDates(d, [{ key: 'wrap', date: '2027-01-05' }, { key: 'oven chip', date: '2027-01-04' }], NOW)
    expect(week(d).lunchIds).toEqual(['wraps', 'soup', 'soup'])
    expect(week(d).mealIds[0]).toBe('fish')
  })
  it('shows seven days, with a gap where nothing is picked', () => {
    const days = weekDays(togglePick(lunches(), 'soup', NOW, 'lunch'))
    expect(days).toHaveLength(7)
    expect(days[0]).toMatchObject({ label: 'Mon 4 Jan', meals: [{ slot: 'lunch', plan: { meal: { id: 'soup' } } }, { slot: 'dinner', plan: { meal: { id: 'spag' } } }] })
    expect(days[1].meals[0].plan).toBeNull()
    expect(weekDays({ ...lunches(), weeks: [] })).toEqual([])
    expect(weekDays(startWeek(lunches(), '2027-01-11', NOW))).toEqual([])
  })
  it('a deleted or inactive meal leaves every list', () => {
    let d = addDay(addDay(lunches(), 'salad', NOW, 'lunch'), 'salad', NOW, 'lunch')
    d = addDay(d, 'soup', NOW, 'lunch')
    for (const next of [deleteMeal(d, 'salad', NOW), setActive(d, ['salad'], false, NOW)]) {
      expect(week(next)).toMatchObject({ lunchIds: ['soup'], mealIds: ['spag', 'stirfry', 'fish'] })
    }
  })
  it('a varied week fills one of them with meals that suit it, new ones first', () => {
    const filled = fillWeek(lunches(), NOW, 'lunch')
    expect(week(filled).lunchIds).toHaveLength(3)
    expect(week(filled).lunchIds?.at(-1)).toBe('salad')
    expect(week(filled).mealIds).toEqual(week(lunches()).mealIds)
    const hidden = plan({ ...togglePick({ ...lunches(), weeks: [] }, 'salad', NOW, 'lunch') }, 'dinner')
    expect(week(fillWeek(hidden, NOW)).mealIds).toEqual(week(fillWeek({ ...lunches(), weeks: [] }, NOW)).mealIds)
    expect(week(fillWeek({ ...lunches(), weeks: [] }, NOW)).mealIds).not.toContain('soup')
  })
})

describe('shopping for a meal on several days', () => {
  it('multiplies amounts, and says how many times when there is no number', () => {
    let d = lunches()
    for (let i = 0; i < 3; i++) d = addDay(d, 'soup', NOW, 'lunch')
    expect(item(d, 'Carrots')).toMatchObject({ amounts: ['1500 g'], meals: ['Vegetable soup (3 days)'] })
    expect(item(d, 'Parsley')?.amounts).toEqual(['a handful 3 times'])
    expect(item(d, 'Salt')?.amounts).toEqual(['3 times'])
  })
  it('scales for people and days together, and counts a meal at lunch and dinner', () => {
    let d = addDay(lunches(), 'salad', NOW, 'lunch')
    expect(item(d, 'Cherry tomatoes')).toMatchObject({ amounts: ['500 g'], meals: ['Chicken salad (2 times)'] })
    d = { ...d, meals: d.meals.map((m) => (m.id === 'salad' ? { ...m, serves: 4, cookFor: 2 } : m)) }
    expect(item(d, 'Cherry tomatoes')?.amounts).toEqual(['250 g'])
  })
})

describe('two people changing a week with a repeated meal', () => {
  it('keeps what each added, and every day of the repeat', () => {
    const last = { lunchIds: ['soup', 'soup', 'wraps'] }
    const merged = (theirs: string[], mine: string[]) => threeWay({ lunchIds: theirs }, last, { lunchIds: mine })
    expect(merged(['soup', 'soup', 'wraps', 'pasta'], ['soup', 'soup', 'wraps', 'curry'])).toEqual({ merged: { lunchIds: ['soup', 'soup', 'wraps', 'pasta', 'curry'] }, clashes: [] })
    expect(merged(['soup', 'wraps'], ['soup', 'soup', 'wraps', 'curry']).merged).toEqual({ lunchIds: ['soup', 'wraps', 'curry'] })
  })
})

describe('files, sharing and Gemini', () => {
  it('a file keeps it all, an older one still opens, and a wrong one is refused', () => {
    const d = addDay(lunches(), 'soup', NOW, 'lunch')
    expect(parseJson(exportJson(d))).toEqual(d)
    expect(parseJson(exportJson(sampleData()))).toEqual(sampleData())
    expect(() => parseJson(JSON.stringify({ ...d, planned: [{ ...d.planned![0], slots: ['snack'] }] }))).toThrow()
    expect(() => parseJson(JSON.stringify({ ...d, weeks: [{ ...week(d), lunchIds: [1] }] }))).toThrow()
    expect(plannedSlots(mergeData(sampleData(), d))).toEqual(['lunch', 'dinner'])
  })
  it('sharing the week takes its lunches and what is planned', () => {
    const d = addDay(lunches(), 'soup', NOW, 'lunch')
    const records = SHARE_MEALS.toRecords(d)
    expect(records.planned).toEqual(d.planned)
    expect(SHARE_MEALS.withRecords(emptyMenu(), records)).toMatchObject({ planned: d.planned, weeks: d.weeks })
  })
  it('Gemini is asked for what is planned, and dinners alone are asked for as before', () => {
    expect(suggestPrompt('x', 'summer', sampleData())).toContain('Suggest dinners for a household')
    expect(suggestPrompt('x', 'summer', sampleData())).not.toContain('goodFor')
    const d = lunches()
    expect(suggestPrompt('x', 'summer', d)).toMatch(/^Suggest lunches and dinners .*\n?[\s\S]*"goodFor"/)
    const reply = JSON.stringify([{ name: 'Pea soup', goodFor: ['lunch', 'brunch'], ingredients: [{ name: 'Peas' }] }, { name: 'Pie', ingredients: [{ name: 'Flour' }] }])
    const found = parseSuggestReply(reply, d)!
    expect(found.map((m) => m.slots)).toEqual([['lunch'], undefined])
    expect(parseSuggestReply(reply, plan(d, 'lunch'))![1].slots).toEqual(['lunch'])
    expect(meal(addSuggestedMeal(d, found[0], NOW, 'p', ['i']), 'p').slots).toEqual(['lunch'])
  })
  it('changing in bulk can mark what meals are good for', () => {
    const d = addDay(lunches(), 'soup', NOW, 'lunch')
    expect(bulkPrompt('x', d)).toContain("This week's lunches, in order: Vegetable soup.")
    const [mark, add, ...rest] = parseBulk('[{"kind":"setGoodFor","meal":"spag","goodFor":["lunch"]},{"kind":"addMeal","name":"Porridge","ingredients":[],"goodFor":["breakfast"]},{"kind":"setGoodFor","meal":"spag","goodFor":[]}]', d)
    expect(rest).toEqual([])
    expect(describeBulk(mark, d)).toBe('Mark "Spaghetti bolognese" as good for lunch')
    expect(describeBulk(add, d)).toContain(', good for breakfast')
    const after = applyBulk(d, [mark, add], () => 'new', NOW)
    expect([meal(after, 'spag').slots, meal(after, 'new').slots]).toEqual([['lunch'], ['breakfast']])
  })
})
