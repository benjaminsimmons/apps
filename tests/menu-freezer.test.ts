import { describe, expect, it } from 'vitest'
import {
  FREEZER_NAME, FREEZER_TAKEN, LOW, MADE_DATE, MONTHS, NEW_ITEM, NONE_LEFT, NO_FREEZER_ITEM, PORTIONS, addFreezer, addFreezerIngredient, bestBy, countBatch, deleteFreezer,
  findFreezer, liveFreezer, madeBatch, portionsLeft, putBack, runningLow, setFreezerRecipe, takeOne, updateFreezer,
} from '../src/menu/freezer.ts'
import { addFreezerIdea, freezerPrompt, freezingLine, parseFreezerReply } from '../src/menu/freezerAi.ts'
import { freezerRows } from '../src/menu/freezerRows.ts'
import { cancelBatch, planBatch } from '../src/menu/planBatch.ts'
import { toggleHave } from '../src/menu/tickOff.ts'
import { haveList, shoppingList } from '../src/menu/shopping.ts'
import { renameShop, shopNames } from '../src/menu/shops.ts'
import { exportJson, mergeData, parseJson } from '../src/menu/transfer.ts'
import { startWeek } from '../src/menu/week.ts'
import { emptyMenu, type MenuData } from '../src/menu/types.ts'
import { addMonths } from '../src/shared/dates.ts'
import { NOW, sampleData } from './menu-fixtures.ts'

const day = (n: number) => new Date(NOW.getTime() - n * 86_400_000).toISOString().slice(0, 10)
const muffins = (data: MenuData = emptyMenu()): MenuData =>
  addFreezerIngredient(addFreezer(data, { ...NEW_ITEM, name: ' Banana muffins ' }, NOW, 'm'), 'm', { name: 'Bananas', amount: '3', shop: 'ALDI', aisle: 'veg' }, NOW, 'i1')
const names = (data: MenuData) => shoppingList(data).flatMap((s) => s.aisles.flatMap((a) => a.items.map((i) => i.name)))
const batches = (data: MenuData) => findFreezer(data, 'm').batches

describe('freezer snacks', () => {
  it('add, change and delete, with checks', () => {
    const d = muffins()
    expect(liveFreezer(d)[0]).toMatchObject({ name: 'Banana muffins', kind: 'snack', makes: 12, low: 2, months: 3, batches: [] })
    expect(() => addFreezer(d, { ...NEW_ITEM, name: ' ' }, NOW, 'x')).toThrow(FREEZER_NAME)
    expect(() => addFreezer(d, { ...NEW_ITEM, name: 'banana MUFFINS' }, NOW, 'x')).toThrow(FREEZER_TAKEN)
    for (const [wrong, says] of [[{ makes: 0 }, PORTIONS], [{ makes: NaN }, PORTIONS], [{ low: -1 }, LOW], [{ months: 1.5 }, MONTHS]] as const)
      expect(() => updateFreezer(d, 'm', { ...NEW_ITEM, name: 'Banana muffins', ...wrong }, NOW)).toThrow(says)
    const changed = updateFreezer(setFreezerRecipe(d, 'm', ' Mash. ', NOW), 'm', { name: 'Muffins', kind: 'dessert', makes: 6, low: 0, months: 2 }, NOW)
    expect(findFreezer(changed, 'm')).toMatchObject({ name: 'Muffins', kind: 'dessert', makes: 6, recipe: 'Mash.', ingredients: [{ name: 'Bananas' }] })
    expect('recipe' in findFreezer(setFreezerRecipe(changed, 'm', '', NOW), 'm')).toBe(false)
    const gone = deleteFreezer(d, 'm', NOW)
    expect(liveFreezer(gone)).toEqual([])
    expect(() => takeOne(gone, 'm', NOW)).toThrow(NO_FREEZER_ITEM)
  })

  it('batches: the oldest is eaten first, one goes back where it came from, and a count can be put right', () => {
    let d = madeBatch(madeBatch(muffins(), 'm', 12, day(1), NOW), 'm', 1, day(9), NOW)
    expect(batches(d)).toEqual([{ made: day(9), left: 1 }, { made: day(1), left: 12 }])
    d = takeOne(d, 'm', NOW)
    expect(batches(d)).toEqual([{ made: day(1), left: 12 }])
    expect(batches(putBack(d, 'm', day(9), NOW))).toEqual([{ made: day(9), left: 1 }, { made: day(1), left: 12 }])
    expect(batches(madeBatch(d, 'm', 4, day(1), NOW))).toEqual([{ made: day(1), left: 16 }])
    expect(batches(countBatch(d, 'm', day(1), 5, NOW))).toEqual([{ made: day(1), left: 5 }])
    const none = countBatch(d, 'm', day(1), 0, NOW)
    expect(portionsLeft(findFreezer(none, 'm'))).toBe(0)
    expect(() => takeOne(none, 'm', NOW)).toThrow(NONE_LEFT)
    expect(() => madeBatch(d, 'm', 0, day(1), NOW)).toThrow(PORTIONS)
    expect(() => madeBatch(d, 'm', 5, day(-3), NOW)).toThrow(MADE_DATE)
  })

  it('running low and best by: marked in the list, and quiet once a batch is planned', () => {
    let d = madeBatch(muffins(), 'm', 3, '2026-01-31', NOW)
    expect(bestBy(findFreezer(d, 'm'), batches(d)[0])).toBe('2026-04-30')
    expect(addMonths('2026-12-15', 1)).toBe('2027-01-15')
    expect(runningLow(d)).toEqual([])
    expect(freezerRows(d, 'snack', '2026-04-30')[0].warning).toBe('')
    d = takeOne(d, 'm', NOW)
    expect(freezerRows(d, 'snack', '2026-05-01')[0]).toMatchObject({ facts: '2 in the freezer · oldest best by Thu 30 Apr 2026', warning: 'Some are past their best · Time to make more', oldest: '2026-01-31' })
    expect(freezerRows(d, 'dessert', '2026-05-01')).toEqual([])
    expect(runningLow(planBatch(d, 'm', NOW))).toEqual([])
  })

  it('a planned batch is on the shopping list until it is made or cancelled, into a new week too', () => {
    const d = planBatch(muffins(), 'm', NOW)
    expect(d.weeks).toHaveLength(1)
    expect(shoppingList(d)[0]).toMatchObject({ shop: 'ALDI', aisles: [{ items: [{ name: 'Bananas', amounts: ['3'], meals: ['Banana muffins (to freeze)'] }] }] })
    expect(names(startWeek(d, day(0), NOW))).toEqual(['Bananas'])
    expect(names(cancelBatch(d, 'm', NOW))).toEqual([])
    expect(names(madeBatch(d, 'm', 12, day(0), NOW))).toEqual([])
  })

  it('a second batch in the same week is bought again, but what a meal needed and has stays ticked', () => {
    let d = planBatch(muffins(sampleData()), 'm', NOW)
    const key = 'banana'
    expect(shoppingList(d).flatMap((s) => s.aisles.flatMap((a) => a.items)).find((i) => i.name === 'Bananas')?.key).toBe(key)
    const other = shoppingList(d).flatMap((s) => s.aisles.flatMap((a) => a.items)).find((i) => i.name !== 'Bananas')?.key ?? ''
    d = toggleHave(toggleHave(d, key, NOW), other, NOW)
    expect(names(d)).not.toContain('Bananas')
    d = planBatch(madeBatch(d, 'm', 12, day(0), NOW), 'm', NOW)
    expect(names(d)).toContain('Bananas')
    expect(haveList(d).map((h) => h.key)).toEqual([other])
  })

  it('shops: used ones are listed, and renaming one reaches the freezer snacks', () => {
    expect(shopNames(muffins())).toEqual(['ALDI'])
    expect(findFreezer(renameShop(muffins(), 'ALDI', 'Coles', NOW, () => 's'), 'm').ingredients[0].shop).toBe('Coles')
  })

  it('file: comes back whole, older files stay without it, bad ones are refused, and the newest change wins', () => {
    const d = madeBatch(planBatch(muffins(), 'm', NOW), 'm', 12, day(0), NOW)
    expect(parseJson(exportJson(d))).toEqual(d)
    expect('freezer' in parseJson(exportJson(emptyMenu()))).toBe(false)
    const bad = (more: object) => () => parseJson(JSON.stringify({ ...d, freezer: [{ ...findFreezer(d, 'm'), ...more }] }))
    for (const more of [{ kind: 'dinner' }, { makes: 0 }, { batches: [{ made: 'today', left: 1 }] }, { batches: [{ made: day(0), left: 0 }] }, { months: 25 }, { makes: 201 }, { low: 100 }, { ingredients: [{}] }]) expect(bad(more)).toThrow()
    const messy = { ...d, freezer: [{ ...findFreezer(d, 'm'), batches: [{ made: day(1), left: 12 }, { made: day(9), left: 2 }, { made: day(1), left: 6 }] }] }
    expect(batches(takeOne(parseJson(JSON.stringify(messy)), 'm', NOW))).toEqual([{ made: day(9), left: 1 }, { made: day(1), left: 18 }])
    const later = takeOne(d, 'm', new Date(NOW.getTime() + 1000))
    expect(portionsLeft(findFreezer(mergeData(d, later), 'm'))).toBe(11)
    expect(mergeData(emptyMenu(), d).freezer).toEqual(d.freezer)
  })

  it('Gemini: asked for things that freeze, and only new, whole ideas are read', () => {
    const d = muffins()
    const prompt = freezerPrompt('no nuts', d)
    expect(prompt).toContain('suggest different ones: Banana muffins.')
    expect(prompt).toContain('use one of these shops, or "" when any shop will do: ALDI.')
    expect(prompt.endsWith('no nuts')).toBe(true)
    const oats = { name: 'Oats', amount: '200 g', shop: 'aldi', aisle: 'pantry' }
    const reply = 'Here: ' + JSON.stringify([{ name: 'Banana Muffins', ingredients: [oats] }, { name: 'Empty', ingredients: [] }, { name: 'Oat bars', kind: 'dessert', makes: 16, months: 99, ingredients: [oats] }])
    const ideas = parseFreezerReply(reply, d)
    expect(ideas).toEqual([{ name: 'Oat bars', kind: 'dessert', makes: 16, low: 2, months: 3, ingredients: [{ ...oats, shop: 'ALDI' }] }])
    expect(parseFreezerReply('sorry', d)).toBeNull()
    const added = addFreezerIdea(d, ideas![0], NOW, 'o', ['x'])
    expect(findFreezer(added, 'o')).toMatchObject({ name: 'Oat bars', batches: [], ingredients: [{ id: 'x', name: 'Oats' }] })
    expect(freezingLine(findFreezer(added, 'o'))).toContain('dessert made in one batch of 16 portions')
  })
})
