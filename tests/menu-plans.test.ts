// Planning several weeks ahead, each with its own dates, size and shopping list.
import { describe, expect, it } from 'vitest'
import { currentWeek } from '../src/menu/currentWeek.ts'
import { addExtraToWeek } from '../src/menu/extras.ts'
import { deleteMeal } from '../src/menu/meals.ts'
import { beginNext, extrasLeft, nextStart, setFirstDay } from '../src/menu/nextPlan.ts'
import { daysText, inPlan, planAt, planName, planStart } from '../src/menu/plans.ts'
import { planRows, pickedBeside, pickedElsewhere, places } from '../src/menu/planRows.ts'
import { changesThisPlan, comesOff, planChoice, setPlan, withDays, type PlanChoice } from '../src/menu/planSettings.ts'
import { SHARE_MEALS } from '../src/menu/shareMeals.ts'
import { forDays, rangeText, shopRange } from '../src/menu/shopDays.ts'
import { haveList, shoppingList } from '../src/menu/shopping.ts'
import { toggleHave } from '../src/menu/tickOff.ts'
import { exportJson, parseJson } from '../src/menu/transfer.ts'
import { fillWeek } from '../src/menu/variety.ts'
import { addDay, moveMeal, recordDates, slotDays, slotMeals, sortWeek, togglePick } from '../src/menu/week.ts'
import type { MenuData, Slot } from '../src/menu/types.ts'
import { NOW, sampleData } from './menu-fixtures.ts'

const pick = (id: string, slot?: Slot) => (d: MenuData) => togglePick(d, id, NOW, slot)
const next = (data: MenuData, ...ids: string[]) => ids.reduce((d, id) => inPlan(d, 1, pick(id)), data)
const ids = (data: MenuData, ahead = 0, slot: Slot = 'dinner') => slotDays(planAt(data, ahead), slot).map((m) => m?.id ?? '')
const size = (data: MenuData, change: Partial<PlanChoice>, when: 'now' | 'next' = 'now') => setPlan(data, { ...planChoice(data), ...change }, when, NOW)
const dinners = (n: number) => ({ breakfast: 7, lunch: 7, dinner: n })
const names = (data: MenuData, from: string, days: number) => shoppingList(data, shopRange(from, days)).flatMap((g) => g.aisles.flatMap((a) => a.items.map((i) => i.name)))

describe('a later week', () => {
  it('has its own meals and follows on from this one, which is left alone', () => {
    const data = next(sampleData(), 'pizza', 'spag')
    expect(ids(data)).toEqual(['spag', 'stirfry', 'salad', 'fish'])
    expect(ids(data, 1)).toEqual(['pizza', 'spag'])
    expect(data.weeks.map((w) => [w.id, w.begun])).toEqual([['this-week', undefined], ['plan-1', undefined]])
    expect([0, 1, 2].map((n) => planStart(data, n))).toEqual(['2027-01-04', '2027-01-11', '2027-01-18'])
    expect(planStart(setFirstDay(data, '2027-01-06', NOW), 1)).toBe('2027-01-13')
    expect(parseJson(exportJson(data))).toEqual(data)
  })
  it('shows in the row of weeks with its dates and dinners', () => {
    expect(planRows(next(sampleData(), 'pizza'))).toEqual([
      { name: 'This week', days: '4 to 10 Jan', picked: '4 of 7' }, { name: 'Next week', days: '11 to 17 Jan', picked: '1 of 7' },
      { name: 'In 2 weeks', days: '18 to 24 Jan', picked: 'Empty' }, { name: 'In 3 weeks', days: '25 to 31 Jan', picked: 'Empty' },
    ])
    expect(planRows({ ...sampleData(), weeks: [] })).toEqual([])
    expect(daysText('2027-01-28', '2027-02-03')).toBe('28 Jan to 3 Feb')
    expect(planName(size(sampleData(), { days: 14 }), 1)).toBe('Next plan')
  })
  it('says which meals are in other weeks, and a varied week leaves its neighbours\' until last', () => {
    const data = next(sampleData(), 'pizza')
    expect([...pickedElsewhere(data, 1)]).toEqual([['spag', 'this week'], ['stirfry', 'this week'], ['salad', 'this week'], ['fish', 'this week']])
    expect(pickedBeside(data, 0)).toEqual(['pizza'])
    const filled = inPlan(sampleData(), 2, (d) => fillWeek(d, NOW, 'dinner', ['spag', 'stirfry', 'salad', 'fish']))
    expect(ids(filled, 2)[0]).toBe('pizza')
  })
  it('loses a deleted meal with this one, but a finished week keeps it', () => {
    let data = beginNext(next(sampleData(), 'spag'), '2027-01-11', false, NOW)
    data = deleteMeal(next(data, 'spag', 'pizza'), 'spag', NOW)
    expect(data.weeks.map((w) => [w.id, w.mealIds.includes('spag')])).toEqual([['this-week', true], ['plan-1', false], ['plan-2', false]])
  })
})

describe('starting the next week', () => {
  const ready = () => addExtraToWeek(addExtraToWeek(next(sampleData(), 'pizza'), { name: 'Milk', shop: '', aisle: 'dairy' }, NOW, 'milk'), { name: 'Foil', shop: '', aisle: 'other' }, NOW, 'foil')
  it('makes it this week with its meals, and keeps the finished one', () => {
    const data = beginNext(ready(), '2027-01-11', false, NOW)
    expect(currentWeek(data)).toMatchObject({ id: 'plan-1', start: '2027-01-11', mealIds: ['pizza'], begun: true })
    expect(currentWeek(data)?.extras).toBeUndefined()
    expect(data.weeks.find((w) => w.id === 'this-week')).toMatchObject({ mealIds: ['spag', 'stirfry', 'salad', 'fish'], size: { slots: ['dinner'] } })
    expect(planRows(data)[1].days).toBe('18 to 24 Jan')
  })
  it('keeps the extra items not ticked off when asked to', () => {
    const data = toggleHave(ready(), 'milk', NOW)
    expect(extrasLeft(data).map((e) => e.name)).toEqual(['Foil'])
    expect(currentWeek(beginNext(data, '2027-01-11', true, NOW))?.extras).toEqual(['foil'])
  })
  it('starts straight after this one, or today when that whole week has gone by', () => {
    expect(nextStart(sampleData(), '2027-01-13')).toBe('2027-01-11')
    expect(nextStart(sampleData(), '2027-01-18')).toBe('2027-01-18')
  })
  it('removes finished weeks after a year', () => {
    const old = beginNext(sampleData(), '2027-01-11', false, NOW)
    const data = beginNext(old, '2028-01-20', false, new Date('2028-01-20T09:00:00Z'))
    expect(data.weeks.map((w) => [w.id, w.deleted === true])).toEqual([['this-week', true], ['plan-1', false], ['plan-2', false]])
  })
})

describe('how many days and meals to plan', () => {
  it('a change for now cuts this week, and says which meals come off', () => {
    const data = next(sampleData(), 'pizza', 'spag', 'fish')
    const choice = { ...planChoice(data), counts: dinners(2) }
    expect(changesThisPlan(data, choice)).toBe(true)
    expect(comesOff(data, choice, 'now')).toEqual(['This week: Chicken salad, Fish and chips', 'Next week: Fish and chips'])
    expect(comesOff(data, choice, 'next')).toEqual(['Next week: Fish and chips'])
    expect(comesOff(data, { ...choice, counts: dinners(5) }, 'now')).toEqual([])
    expect(ids(setPlan(data, choice, 'now', NOW))).toEqual(['spag', 'stirfry', '', '', '', '', ''].slice(0, 2))
    expect(comesOff(data, { ...planChoice(data), ahead: 0 }, 'next')).toEqual(['Next week: Homemade pizza, Spaghetti bolognese, Fish and chips'])
  })
  it('a change for later leaves this week as it is, until it is asked for now', () => {
    const later = size(next(sampleData(), 'pizza'), { days: 5, counts: dinners(3) }, 'next')
    expect(ids(later)).toHaveLength(4)
    expect(planRows(later).map((r) => [r.days, r.picked])).toEqual([['4 to 10 Jan', '4 of 7'], ['11 to 15 Jan', '1 of 3'], ['16 to 20 Jan', 'Empty'], ['21 to 25 Jan', 'Empty']])
    expect(places(beginNext(later, '2027-01-11', false, NOW))).toBe(3)
    expect(planRows(size(later, {}))[0]).toMatchObject({ days: '4 to 8 Jan', picked: '3 of 3' })
  })
  it('a meal planned every day stays so when the days change', () => {
    const choice = { ...planChoice(sampleData()), counts: dinners(5) }
    expect(withDays(choice, 14)).toMatchObject({ days: 14, counts: { lunch: 14, dinner: 5 }, shopDays: 14 })
    expect(withDays(choice, 3).counts.dinner).toBe(3)
    expect(withDays({ ...choice, shopDays: 10 }, 14).shopDays).toBe(10)
  })
  it('a file with sizes out of range is refused', () => {
    const data = size(sampleData(), { days: 14, shopDays: 10 })
    expect(parseJson(exportJson(data))).toEqual(data)
    for (const bad of [{ days: 15 }, { counts: { dinner: 0 } }, { ahead: 9 }, { shopDays: 29 }]) {
      expect(() => parseJson(JSON.stringify({ ...data, planned: [{ ...data.planned?.[0], ...bad }] }))).toThrow()
    }
  })
})

describe('free nights', () => {
  const five = () => size(sampleData(), { counts: dinners(4) })
  it('show once every meal is picked, and can be swapped with a meal', () => {
    let data = moveMeal(five(), 'fish', 1, NOW, 'dinner', 3)
    expect(ids(data)).toEqual(['spag', 'stirfry', 'salad', '', 'fish'])
    data = moveMeal(data, '', -1, NOW, 'dinner', 3)
    expect(ids(data)).toEqual(['spag', 'stirfry', '', 'salad', 'fish'])
    expect(slotMeals(data, 'dinner')).toHaveLength(4)
    expect(() => addDay(data, 'pizza', NOW)).toThrow('4 meals are picked already')
  })
  it('stay where they are when the week is put in date order', () => {
    const data = moveMeal(five(), 'fish', 1, NOW, 'dinner', 3)
    expect(ids(sortWeek(recordDates(data, [{ key: 'chicken thigh', date: '2027-01-04' }], NOW), NOW))).toEqual(['stirfry', 'salad', 'spag', '', 'fish'])
  })
  it('are filled last when a meal is added', () => {
    let data = size(moveMeal(five(), 'fish', 1, NOW, 'dinner', 3), { counts: dinners(7) })
    for (let i = 0; i < 3; i++) data = addDay(data, 'pizza', NOW)
    expect(ids(data)).toEqual(['spag', 'stirfry', 'salad', 'pizza', 'fish', 'pizza', 'pizza'])
  })
})

describe('shopping for the days chosen', () => {
  // Chicken thighs are needed on Tue 5 and Wed 6, and again next week on Mon 11.
  const data = () => next(sampleData(), 'stirfry')
  it('covers part of a week, or runs into the next', () => {
    expect(names(data(), '2027-01-04', 1)).toEqual(['Beef mince', 'Spaghetti', 'Tinned tomatoes'])
    const thighs = shoppingList(data(), shopRange('2027-01-04', 10)).flatMap((g) => g.aisles.flatMap((a) => a.items)).find((i) => i.key === 'chicken thigh')
    expect(thighs).toMatchObject({ amounts: ['1600 g'], days: ['2027-01-05', '2027-01-06', '2027-01-11'] })
    expect(forDays(thighs?.days ?? [])).toBe('Tue 5, Wed 6 and Mon 11 Jan')
    expect(rangeText(data(), shopRange('2027-01-04', 10))).toBe('Everything for 4 to 13 Jan: 5 dinners.')
    expect(rangeText(data(), shopRange('2027-02-04', 3))).toBe('Everything for 4 to 6 Feb: no meals picked.')
  })
  it('a tick covers only the days shopped for', () => {
    const range = shopRange('2027-01-04', 2)
    const bought = toggleHave(data(), 'chicken thigh', NOW, true, range)
    expect(haveList(bought, range).map((i) => i.name)).toEqual(['Chicken thighs'])
    expect(names(bought, '2027-01-04', 2)).not.toContain('Chicken thighs')
    expect(shoppingList(bought, shopRange('2027-01-04', 7)).flatMap((g) => g.aisles.flatMap((a) => a.items)).find((i) => i.key === 'chicken thigh')).toMatchObject({ amounts: ['400 g'], days: ['2027-01-06'] })
    const back = toggleHave(bought, 'chicken thigh', NOW, false, range)
    expect(currentWeek(back)).toMatchObject({ have: [] })
    expect(currentWeek(back)?.haveTo).toBeUndefined()
  })
  it('a tick over two weeks is kept in both, and is there when the next one starts', () => {
    const bought = toggleHave(data(), 'chicken thigh', NOW, true, shopRange('2027-01-04', 10))
    expect(names(bought, '2027-01-04', 14)).not.toContain('Chicken thighs')
    expect(bought.weeks.map((w) => [w.have, w.haveTo])).toEqual([[['chicken thigh'], undefined], [['chicken thigh'], { 'chicken thigh': '2027-01-13' }]])
    expect(haveList(beginNext(bought, '2027-01-11', false, NOW)).map((i) => i.name)).toEqual(['Chicken thighs'])
    expect(parseJson(exportJson(bought))).toEqual(bought)
  })
  it('an item left on the extra list is ticked in this week even when next week needs it too', () => {
    const extra = addExtraToWeek(next(sampleData(), 'pizza'), { name: 'Cheese', shop: '', aisle: 'dairy' }, NOW, 'cheese')
    const ticked = toggleHave(extra, 'cheese', NOW, true, shopRange('2027-01-04', 14))
    expect(names(ticked, '2027-01-04', 14)).not.toContain('Cheese')
  })
  it('the settings give the days', () => {
    expect(shoppingList(size(data(), { shopDays: 1 })).map((g) => g.shop)).toEqual(['ALDI'])
  })
})

it('a shared week sends its later weeks\' meals, but not a finished one\'s', () => {
  const data = next(beginNext(sampleData(), '2027-01-11', false, NOW), 'pizza')
  const keys = (id: string) => SHARE_MEALS.keysOf('meals', data.meals.find((m) => m.id === id) ?? data.meals[0], data)
  expect(keys('pizza')).toContain('week')
  expect(keys('spag')).toEqual(['spag'])
})
