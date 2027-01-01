// Faults found reviewing "plan several weeks ahead": each was wrong before its fix.
import { describe, expect, it } from 'vitest'
import { currentWeek } from '../src/menu/currentWeek.ts'
import { addExtraToWeek } from '../src/menu/extras.ts'
import { planBatch } from '../src/menu/planBatch.ts'
import { beginNext, setFirstDay } from '../src/menu/nextPlan.ts'
import { inPlan, ofWeek, planAt, planPhrase } from '../src/menu/plans.ts'
import { pickSavedWeek, saveWeek, savedWeekRows } from '../src/menu/savedWeeks.ts'
import { planChoice, setPlan } from '../src/menu/planSettings.ts'
import { saveReceipt, toBuy } from '../src/menu/receipt.ts'
import { chosenRange, shopRange } from '../src/menu/shopDays.ts'
import { toggleHave } from '../src/menu/tickOff.ts'
import { parseJson, exportJson } from '../src/menu/transfer.ts'
import { joinWeek, stampWeeks } from '../src/menu/weekChanges.ts'
import { recordDates, slotDays, sortWeek, togglePick } from '../src/menu/week.ts'
import type { MenuData, Week } from '../src/menu/types.ts'
import { NOW, sampleData } from './menu-fixtures.ts'

/** Seven dinners, each with rice; dinner 2 and 6 share mince that goes off. */
function riceWeek(start = '2027-01-08'): MenuData {
  const meals = [1, 2, 3, 4, 5, 6, 7].map((n) => ({ id: 'm' + n, name: 'Meal ' + n, updatedAt: NOW.toISOString(), ingredients: [
    { id: 'rice', name: 'Rice', amount: '1 cup', shop: '', aisle: 'pantry' as const }, ...(n === 2 || n === 6 ? [{ id: 'mince', name: 'Beef mince', amount: '', shop: '', aisle: 'meat' as const }] : []),
  ] }))
  return { ...sampleData(), meals, extras: [], weeks: [{ id: 'this-week', start, mealIds: meals.map((m) => m.id), bestBefore: {}, byHand: false, updatedAt: NOW.toISOString() }] } as unknown as MenuData
}
const riceDays = (data: MenuData) => toBuy(data).some((t) => t.key === 'rice') ? sampleDays(data) : 0
const sampleDays = (data: MenuData) => 7 - (currentWeek(data)?.have?.includes('rice') ? currentWeek(data)?.haveDays?.rice ?? 7 : 0)
const shown = (data: MenuData) => slotDays(data, 'dinner').map((m) => m?.id ?? '')
const five = (data: MenuData) => setPlan(data, { ...planChoice(data), counts: { breakfast: 7, lunch: 7, dinner: 5 } }, 'now', NOW)
const at = (minute: number) => new Date(NOW.getTime() + minute * 60000)

describe('a tick for some of the days', () => {
  it('moves with the week', () => {
    const data = toggleHave(riceWeek(), 'rice', NOW, true, shopRange('2027-01-08', 3))
    for (const day of ['2027-01-08', '2027-01-04', '2027-01-11']) expect(riceDays(setFirstDay(data, day, NOW))).toBe(4)
    const ahead = toggleHave(inPlan(riceWeek(), 1, (d) => togglePick(d, 'm1', NOW)), 'rice', NOW, true, shopRange('2027-01-08', 8))
    expect(toBuy(beginNext(ahead, '2027-01-20', false, NOW))).toEqual([])
    expect(parseJson(exportJson(data))).toEqual(data)
  })
  it('the newest of two people\'s ticks decides its days', () => {
    const start = riceWeek()
    const some = stampWeeks(start, toggleHave(start, 'rice', at(1), true, shopRange('2027-01-08', 3)), at(1)).weeks[0]
    const all = stampWeeks(start, toggleHave(start, 'rice', at(2), true), at(2)).weeks[0]
    for (const [a, b] of [[some, all], [all, some]]) {
      const joined = joinWeek(a, b)
      expect([joined.have, joined.haveDays]).toEqual([['rice'], undefined])
    }
  })
  it('next week\'s shop does not tick this week\'s meals when an extra has the same name', () => {
    let data = inPlan(riceWeek(), 1, (d) => togglePick(d, 'm1', NOW))
    data = addExtraToWeek(data, { name: 'Rice', shop: '', aisle: 'pantry' }, NOW, 'rice-extra')
    data = toggleHave(data, 'rice', NOW, true, shopRange('2027-01-15', 7))
    expect(riceDays(data)).toBe(7)
    expect(currentWeek(data)?.have).toEqual(['rice'])
    expect(planAt(data, 1).weeks[0].have).toEqual(['rice'])
  })
  it('planning a batch leaves food ticked for a later day', () => {
    let data = setPlan(riceWeek(), { ...planChoice(riceWeek()), shopDays: 3 }, 'now', NOW)
    data = { ...data, freezer: [{ id: 'f', name: 'Muffins', kind: 'snack', portions: 1, makeWhen: 0, months: 1, batches: [], updatedAt: '', ingredients: [{ id: 'milk', name: 'Milk', amount: '', shop: '', aisle: 'dairy' }] }] } as unknown as MenuData
    data = { ...data, meals: data.meals.map((m) => (m.id === 'm6' ? { ...m, ingredients: [...m.ingredients, { id: 'milk', name: 'Milk', amount: '', shop: '', aisle: 'dairy' as const }] } : m)) }
    data = toggleHave(data, 'milk', NOW, true, shopRange('2027-01-08', 7))
    expect(currentWeek(planBatch(data, 'f', NOW))?.have).toEqual(['milk'])
  })
  it('a receipt ticks the days chosen on the list', () => {
    const data = riceWeek()
    const range = chosenRange(data, { from: '2027-01-08', days: 3, week: 'this-week' })
    const saved = saveReceipt(data, [{ name: 'Rice', use: { kind: 'have', key: 'rice' } }], '', NOW, () => 'x', range)
    expect([saved.ticked, riceDays(saved.data)]).toEqual([1, 4])
    expect(chosenRange(data, { from: '2027-01-08', days: 3, week: 'plan-1' })).toEqual(shopRange('2027-01-08', 7))
  })
})

describe('meals out of sight', () => {
  it('stay there when the week is put in date order', () => {
    const data = five(riceWeek())
    expect(shown(data)).toEqual(['m1', 'm2', 'm3', 'm4', 'm5'])
    const dated = recordDates(data, [{ key: 'beef mince', date: '2027-01-10' }], NOW)
    expect(shown(dated)).toEqual(['m2', 'm1', 'm3', 'm4', 'm5'])
    expect(shown(sortWeek(dated, NOW))).toEqual(['m2', 'm1', 'm3', 'm4', 'm5'])
  })
  it('free nights give way to meals two people both added', () => {
    const data = riceWeek()
    data.weeks[0].mealIds = ['m1', '', '', 'm2', 'm3', 'm4', 'm5', 'm6']
    expect(shown(data)).toEqual(['m1', '', 'm2', 'm3', 'm4', 'm5', 'm6'])
  })
  it('a saved week says when it has too many for the plan', () => {
    const data = five(saveWeek(riceWeek(), 'Full', NOW, 's'))
    expect(savedWeekRows(data)[0].tooMany).toBe('There is room for only the first 5 dinners.')
    expect(shown(pickSavedWeek(data, 's', NOW))).toHaveLength(5)
    expect(savedWeekRows(saveWeek(riceWeek(), 'Full', NOW, 's'))[0].tooMany).toBe('')
  })
})

it('a week that was started stays started when an older copy comes back', () => {
  const before = inPlan(riceWeek(), 1, (d) => togglePick(d, 'm1', NOW))
  const started = beginNext(before, '2027-01-15', false, NOW)
  const older = before.weeks.find((w) => w.id === 'plan-1') as Week
  const back = stampWeeks(started, { ...started, weeks: started.weeks.map((w) => (w.id === 'plan-1' ? older : w)) }, at(1))
  expect(currentWeek(back)?.id).toBe('plan-1')
})

it('a finished week loses what was in it after a year', () => {
  let data = beginNext(riceWeek('2025-11-01'), '2026-12-28', false, NOW)
  data = beginNext(data, '2027-01-04', false, NOW)
  const gone = stampWeeks(riceWeek('2025-11-01'), stampWeeks(riceWeek('2025-11-01'), data, NOW), at(1)).weeks.find((w) => w.id === 'this-week')
  expect(gone).toMatchObject({ deleted: true, mealIds: [] })
  expect(gone?.changed).toBeUndefined()
})

it('weeks are named so that they read well in a sentence', () => {
  const data = riceWeek('2027-01-04')
  expect([0, 1, 2].map((n) => ofWeek(planPhrase(data, n), 'meals'))).toEqual(["this week's meals", "next week's meals", 'the meals for the week of 18 Jan'])
})
