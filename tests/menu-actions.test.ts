import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { menuActions, type MenuActions } from '../src/menu/actions.ts'
import { deleteMeal } from '../src/menu/meals.ts'
import { exportJson } from '../src/menu/transfer.ts'
import { shopNames } from '../src/menu/shops.ts'
import { MenuError, emptyMenu, type Meal, type MenuData } from '../src/menu/types.ts'
import type { Change } from '../src/menu/useMenu.ts'
import { NOW, sampleData, sampleMeal } from './menu-fixtures.ts'

function harness(start: MenuData = sampleData()): { a: MenuActions; data: () => MenuData; message: () => string } {
  let data = start
  let message = ''
  let n = 0
  const run = (change: Change): boolean => {
    try { data = change(data, NOW); message = ''; return true } catch (e) {
      if (e instanceof MenuError) { message = e.message; return false }
      throw e
    }
  }
  return { a: menuActions(run, () => 'id' + String(++n)), data: () => data, message: () => message }
}
const meal = (d: MenuData, id: string): Meal | undefined => d.meals.find((m) => m.id === id)
const garlic = { name: 'Garlic', amount: '1 bulb', shop: 'ALDI', aisle: 'veg' as const }

describe('menu actions', () => {
  it('imports', () => {
    const source = readFileSync(fileURLToPath(new URL('../src/menu/actions.ts', import.meta.url)), 'utf8')
    for (const name of ['addMeal', 'renameMeal', 'setRecipe', 'deleteMeal', 'deleteMeals', 'setActive', 'addIngredient', 'updateIngredient', 'deleteIngredient', 'setFirstDay', 'beginNext', 'setPlan', 'togglePick', 'moveMeal', 'recordDates', 'sortWeek', 'addSuggestedMeal', 'setPrefs', 'addExtra', 'updateExtra', 'deleteExtra', 'addExtraToWeek', 'removeExtraFromWeek', 'toggleHave', 'applyBulk', 'undoBulk', 'renamePage', 'deletePage', 'fillWeek', 'addShop', 'renameShop', 'moveShop', 'deleteShop', 'saveReceipt']) {
      expect(source, name).toContain(name + ' as ' + name + 'Data')
    }
    const froms = [...source.matchAll(/ from '([^']+)'/g)].map((m) => m[1])
    expect([...new Set(froms)].sort()).toEqual(['../shared/answerUndo.ts', '../shared/records.ts', '../shared/savedPages.ts', './bulk.ts', './extras.ts', './freezerActions.ts', './ingredients.ts', './manyMeals.ts', './meals.ts', './nextPlan.ts', './nutrition.ts', './people.ts', './planSettings.ts', './prefs.ts', './receipt.ts', './season.ts', './shopDays.ts', './shops.ts', './slots.ts', './suggest.ts', './tickOff.ts', './transfer.ts', './types.ts', './useMenu.ts', './variety.ts', './week.ts', './weekChanges.ts'])
    expect(source).toContain('addPage as addPageData')
    const h = harness()
    expect(h.a.togglePick('pizza')).toBe(true)
    expect(h.data().weeks[0].mealIds).toContain('pizza')
  })
  it('nutrition', () => {
    const h = harness()
    expect(h.a.setNutrition('pizza', { calories: 700 })).toBe(true)
    expect(meal(h.data(), 'pizza')?.nutrition).toEqual({ calories: 700 })
    expect(h.a.setNutrition('pizza', { calories: NaN })).toBe(false)
    expect(h.message()).toBe('Enter each nutrition number as 0 to 9,999, or leave it blank.')
    expect(meal(h.data(), 'pizza')?.nutrition).toEqual({ calories: 700 })
  })
  it('add-meal', () => {
    const h = harness(emptyMenu())
    expect(h.a.addMeal('Tacos')).toBe('id1')
    expect(h.data().meals[0]).toMatchObject({ id: 'id1', name: 'Tacos', updatedAt: NOW.toISOString() })
    expect(h.a.addMeal('tacos')).toBeNull()
    expect(h.message()).toBe('There is already a meal with that name.')
  })
  it('add-suggested', () => {
    const h = harness()
    const curry = { name: 'Lamb curry', ingredients: [garlic, { ...garlic, name: 'Lamb', aisle: 'meat' as const }] }
    expect(h.a.addSuggestedMeal(curry)).toBe(true)
    expect(meal(h.data(), 'id1')).toMatchObject({ name: 'Lamb curry', updatedAt: NOW.toISOString() })
    expect(meal(h.data(), 'id1')?.ingredients.map((i) => [i.id, i.name])).toEqual([['id2', 'Garlic'], ['id3', 'Lamb']])
    expect(h.a.addSuggestedMeal({ ...curry, name: 'chicken SALAD' })).toBe(false)
    expect(h.message()).toBe('There is already a meal with that name.')
    expect(h.data().meals.filter((m) => m.name.toLowerCase() === 'chicken salad')).toHaveLength(1)
  })
  it('add-ingredient', () => {
    const h = harness()
    expect(h.a.addIngredient('pizza', garlic)).toBe(true)
    expect(meal(h.data(), 'pizza')?.ingredients.at(-1)).toEqual({ id: 'id1', ...garlic })
    expect(h.a.addIngredient('pizza', { ...garlic, name: '' })).toBe(false)
    expect(h.message()).toBe('Write what the ingredient is.')
  })
  it('the-rest', () => {
    const h = harness()
    expect(h.a.renameMeal('pizza', 'Pizza night')).toBe(true)
    expect(meal(h.data(), 'pizza')?.name).toBe('Pizza night')
    expect(h.a.updateIngredient('spag', 's2', { ...garlic, name: 'Penne' })).toBe(true)
    expect(meal(h.data(), 'spag')?.ingredients[1].name).toBe('Penne')
    expect(h.a.deleteIngredient('spag', 's2')).toBe(true)
    expect(meal(h.data(), 'spag')?.ingredients).toHaveLength(2)
    expect(h.a.moveMeal('spag', 1)).toBe(true)
    expect(h.data().weeks[0].mealIds).toEqual(['stirfry', 'spag', 'salad', 'fish'])
    expect(h.a.sortWeek()).toBe(true)
    expect(h.data().weeks[0].byHand).toBe(false)
    expect(h.a.updateIngredient('fish', 'f2', { name: 'Oven chips', amount: '1 bag', shop: 'Coles', aisle: 'frozen', checkDate: true })).toBe(true)
    expect(h.a.recordDates([{ key: 'oven chip', date: '2027-01-04' }])).toBe(true)
    expect(h.data().weeks[0].mealIds[0]).toBe('fish')
    expect(h.a.deleteMeal('fish')).toBe(true)
    expect(meal(h.data(), 'fish')?.deleted).toBe(true)
    expect(h.a.setFirstDay('2027-01-05')).toBe(true)
    expect(h.data().weeks[0].start).toBe('2027-01-05')
    expect(h.a.beginNext('2027-01-12', false)).toBe(true)
    expect(h.data().weeks.at(-1)).toMatchObject({ id: 'plan-1', start: '2027-01-12', mealIds: [] })
    expect(h.a.setFirstDay('soon')).toBe(false)
    expect(h.message()).toBe('Pick the first day of the week.')
  })
  it('many-meals', () => {
    const h = harness()
    expect(h.a.setActive(['pizza', 'spag'], false)).toBe(true)
    expect(meal(h.data(), 'pizza')).toMatchObject({ inactive: true, updatedAt: NOW.toISOString() })
    expect(meal(h.data(), 'spag')?.inactive).toBe(true)
    expect(h.data().weeks[0].mealIds).toEqual(['stirfry', 'salad', 'fish'])
    expect(h.a.setActive(['pizza'], true)).toBe(true)
    expect('inactive' in (meal(h.data(), 'pizza') ?? {})).toBe(false)
    expect(h.a.deleteMeals(['pizza', 'fish'])).toBe(true)
    expect(meal(h.data(), 'pizza')?.deleted).toBe(true)
    expect(meal(h.data(), 'fish')?.deleted).toBe(true)
    expect(h.data().weeks[0].mealIds).toEqual(['stirfry', 'salad'])
    expect(h.a.deleteMeals([])).toBe(false)
    expect(h.message()).toBe('Tick at least one meal first.')
    expect(h.a.setActive(['fish'], false)).toBe(false)
    expect(h.message()).toBe('That meal no longer exists.')
  })
  it('restore', () => {
    const backup = sampleData()
    backup.meals.push(sampleMeal('gone', 'Gone', [], { deleted: true }))
    const h = harness(emptyMenu())
    expect(h.a.restore(exportJson(backup))).toEqual({ meals: 5, snacks: 0 })
    expect(h.data().meals).toHaveLength(6)
    expect(h.data().weeks).toHaveLength(1)
    expect(h.a.restore('junk')).toBeNull()
    expect(h.message()).toBe('This file is not a Menu planner backup.')
  })
  it('restore-wins', () => {
    const h = harness(deleteMeal(sampleData(), 'spag', NOW))
    expect(h.a.restore(exportJson(sampleData()))).toEqual({ meals: 5, snacks: 0 })
    expect(meal(h.data(), 'spag')?.deleted).toBeUndefined()
    expect(h.data().weeks[0].mealIds).toEqual(['spag', 'stirfry', 'salad', 'fish'])
  })
  it('restore-prefs-extras', () => {
    const here = sampleData()
    here.prefs = [{ id: 'household', updatedAt: NOW.toISOString(), avoid: ['garlic'], allergies: [], level: 'advanced' }]
    here.likes = [{ id: 'household', updatedAt: NOW.toISOString(), text: 'anything' }]
    here.extras = [{ id: 'e-here', updatedAt: NOW.toISOString(), name: 'Bread', shop: '', aisle: 'bakery' }]
    const h = harness(here)
    const backup = sampleData()
    backup.prefs = [{ id: 'household', updatedAt: '2026-01-01T00:00:00.000Z', avoid: ['onion'], allergies: ['peanuts'], level: 'simple' }]
    backup.likes = [{ id: 'household', updatedAt: '2026-01-01T00:00:00.000Z', text: 'keto' }]
    backup.extras = [{ id: 'e1', updatedAt: '2026-01-01T00:00:00.000Z', name: 'Milk', shop: 'ALDI', aisle: 'dairy' }]
    backup.shops = [{ id: 's1', updatedAt: '2026-01-01T00:00:00.000Z', name: 'ALDI', order: 0 }]
    expect(h.a.restore(exportJson(backup))).toEqual({ meals: 5, snacks: 0 })
    expect(h.data().shops).toEqual([{ ...backup.shops[0], updatedAt: NOW.toISOString() }])
    expect(h.data().prefs, 'the backup wins, even over a newer change here').toEqual([{ ...backup.prefs[0], updatedAt: NOW.toISOString() }])
    expect(h.data().likes?.[0].text).toBe('keto')
    expect(h.data().extras?.map((e: { name: string }) => e.name)).toEqual(['Milk', 'Bread'])
    expect(h.data().extras?.[0].updatedAt).toBe(NOW.toISOString())
    const without = harness(here)
    without.a.restore(exportJson(sampleData()))
    expect(without.data().prefs, 'a backup without them leaves these as they are').toEqual(here.prefs)
    expect(without.data().likes).toEqual(here.likes)
    expect(without.data().extras).toEqual(here.extras)
    expect(without.data().shops).toBeUndefined()
  })
  it('restore-replaces', () => {
    const flags: (boolean | undefined)[] = []
    let data = emptyMenu()
    const run = (change: Change, replaceUnreadable?: boolean): boolean => { flags.push(replaceUnreadable); data = change(data, NOW); return true }
    const a = menuActions(run, () => 'x')
    expect(a.restore(exportJson(sampleData()))).toEqual({ meals: 5, snacks: 0 })
    expect(a.renameMeal('pizza', 'Pizza night')).toBe(true)
    expect(flags).toEqual([true, undefined])
    expect(data.meals).toHaveLength(5)
  })
  it('set-recipe', () => {
    const h = harness()
    const setRecipe = (h.a as unknown as { setRecipe(id: string, text: string): boolean }).setRecipe
    expect(setRecipe('pizza', 'Bake it.')).toBe(true)
    expect(meal(h.data(), 'pizza')?.recipe).toBe('Bake it.')
    expect(setRecipe('gone', 'x')).toBe(false)
    expect(h.message()).toBe('That meal no longer exists.')
  })
  it('set-favourite', () => {
    const h = harness()
    expect(h.a.setFavourite('pizza', true)).toBe(true)
    expect(meal(h.data(), 'pizza')?.favourite).toBe(true)
    expect(h.a.setFavourite('gone', true)).toBe(false)
    expect(h.message()).toBe('That meal no longer exists.')
  })
  it('fill-week', () => {
    const h = harness()
    expect(h.a.fillWeek()).toBe(true)
    expect(h.data().weeks.find((w) => w.id === 'this-week')?.mealIds).toEqual(['spag', 'stirfry', 'salad', 'fish', 'pizza'])
    expect(h.a.fillWeek()).toBe(false)
    expect(h.message()).toBe('Every meal that suits is picked already. Press + beside one to have it on more days, or add more meals that suit.')
  })
  it('shops', () => {
    const h = harness()
    expect(h.a.addShop('IGA')).toBe(true)
    expect(h.data().shops?.map((s) => s.name)).toEqual(['ALDI', 'Coles', 'IGA'])
    expect(h.a.addShop('iga')).toBe(false)
    expect(h.message()).toBe('That shop is on the list already.')
    expect(h.a.moveShop('IGA', -1)).toBe(true)
    expect(h.a.renameShop('ALDI', 'Aldi')).toBe(true)
    expect(meal(h.data(), 'spag')?.ingredients[0].shop).toBe('Aldi')
    expect(h.a.deleteShop('Coles')).toBe(true)
    expect(h.data().shops?.filter((s) => s.deleted !== true).sort((a, b) => a.order - b.order).map((s) => s.name)).toEqual(['Aldi', 'IGA'])
    expect(h.a.deleteShop('Coles')).toBe(false)
    expect(h.message()).toBe('That shop is no longer on the list.')
  })
  it('new-shop-typed', () => {
    const h = harness()
    expect(h.a.deleteShop('Coles')).toBe(true)
    expect(h.a.addIngredient('spag', { ...garlic, shop: 'coles' })).toBe(true)
    expect(shopNames(h.data()), 'typing a removed shop brings it back').toEqual(['ALDI', 'coles'])
    expect(h.a.addIngredient('spag', { ...garlic, shop: 'Farmers market' })).toBe(true)
    const ing = meal(h.data(), 'spag')?.ingredients[4]
    expect(h.a.updateIngredient('spag', ing?.id ?? '', { ...garlic, shop: 'IGA' })).toBe(true)
    expect(h.a.addExtra({ name: 'Milk', shop: 'Corner shop', aisle: 'dairy' })).toBe(true)
    expect(h.a.addExtraToWeek({ name: 'Bread', shop: 'Bakery Co', aisle: 'bakery' })).toBe(true)
    const extra = h.data().extras?.[0]
    expect(h.a.updateExtra(extra?.id ?? '', { name: 'Milk', shop: 'Dairy farm', aisle: 'dairy' })).toBe(true)
    expect(shopNames(h.data())).toEqual(['ALDI', 'coles', 'IGA', 'Dairy farm', 'Bakery Co'])
    const plain = harness()
    expect(plain.a.addIngredient('spag', garlic)).toBe(true)
    expect(plain.data().shops, 'a shop already used adds no list').toBeUndefined()
  })
  it('save-receipt', () => {
    const h = harness()
    expect(h.a.saveReceipt([{ name: 'Broccoli', use: { kind: 'have', key: 'broccoli' } }, { name: 'Milk', use: { kind: 'extra', aisle: 'dairy' } }], 'IGA')).toEqual({ ticked: 1, added: 1 })
    expect(h.data().weeks[0].have).toEqual(['broccoli'])
    expect(h.data().extras?.map((x) => x.name + ' ' + x.shop)).toEqual(['Milk IGA'])
    expect(h.a.saveReceipt([{ name: 'Gum', use: { kind: 'skip' } }], '')).toBeNull()
    expect(h.message()).toBe('Choose at least one line to save.')
  })
  it('set-prefs', () => {
    const h = harness()
    expect(h.a.setPrefs({ avoid: ['onion'], allergies: ['peanuts'], level: 'simple' })).toBe(true)
    expect(h.data().prefs).toEqual([{ id: 'household', updatedAt: NOW.toISOString(), avoid: ['onion'], allergies: ['peanuts'], level: 'simple' }])
  })
  it('extras', () => {
    const h = harness()
    expect(h.a.addExtra({ name: 'Milk', shop: 'ALDI', aisle: 'dairy' })).toBe(true)
    expect(h.data().extras?.[0]).toMatchObject({ id: 'id1', name: 'Milk' })
    expect(h.a.addExtraToWeek({ name: 'Bread', shop: '', aisle: 'bakery' })).toBe(true)
    expect(h.data().extras?.[1].id).toBe('id2')
    expect(h.data().weeks[0].extras).toEqual(['id2'])
    expect(h.a.updateExtra('id1', { name: 'Oat milk', shop: '', aisle: 'dairy' })).toBe(true)
    expect(h.a.removeExtraFromWeek('id2')).toBe(true)
    expect(h.data().weeks[0].extras).toEqual([])
    expect(h.a.toggleHave('rice')).toBe(true)
    expect(h.data().weeks[0].have).toEqual(['rice'])
    expect(h.a.deleteExtra('id1')).toBe(true)
    expect(h.a.deleteExtra('id1')).toBe(false)
    expect(h.message()).toBe('That item no longer exists.')
  })
  it('bulk', () => {
    const h = harness()
    const undo = h.a.applyBulk([{ kind: 'addMeal', name: 'Soup', ingredients: [] }, { kind: 'renameMeal', meal: 'spag', name: 'Spag bol' }])
    expect(undo).not.toBeNull()
    expect(h.data().meals.find((m) => m.id === 'id1')?.name).toBe('Soup')
    expect(undo?.after).toBe(h.data())
    expect(undo?.before.meals.find((m: Meal) => m.id === 'spag')?.name).toBe('Spaghetti bolognese')
    if (undo !== null) expect(h.a.undoBulk(undo)).toBe(true)
    expect(h.data().meals.find((m) => m.id === 'spag')?.name).toBe('Spaghetti bolognese')
    expect(h.data().meals.find((m) => m.id === 'id1')?.deleted).toBe(true)
    expect(h.a.applyBulk([{ kind: 'renameMeal', meal: 'spag', name: 'Chicken salad' }])).toBeNull()
    expect(h.message()).toBe('There is already a meal with that name.')
  })
  it('apply-answer', () => {
    const start = sampleData()
    const h = harness(start)
    const file = sampleData()
    file.meals = file.meals.map((m: Meal) => (m.id === 'spag' ? { ...m, name: 'Spag bol' } : m))
    file.meals.push(sampleMeal('soup', 'Leek soup', []))
    file.extras = [{ id: 'e1', updatedAt: '2026-01-01T00:00:00.000Z', name: 'Milk', shop: '', aisle: 'dairy' }]
    file.prefs = [{ id: 'household', updatedAt: '2026-01-01T00:00:00.000Z', avoid: ['onion'], allergies: [], level: 'simple' }]
    file.likes = [{ id: 'household', updatedAt: '2026-01-01T00:00:00.000Z', text: 'keto' }]
    file.shops = [{ id: 's1', updatedAt: '2026-01-01T00:00:00.000Z', name: 'ALDI', order: 0 }]
    const applied = h.a.applyAnswer(exportJson(file))
    expect(applied?.count).toBe(6)
    expect(h.data().shops?.[0].name).toBe('ALDI')
    expect(h.data().likes?.[0].text).toBe('keto')
    expect(applied?.undo.before).toBe(start)
    expect(applied?.undo.after).toBe(h.data())
    expect(meal(h.data(), 'spag')?.name).toBe('Spag bol')
    expect(meal(h.data(), 'soup')?.name).toBe('Leek soup')
    expect(h.data().extras?.map((e: { name: string }) => e.name)).toEqual(['Milk'])
    expect(h.data().prefs?.[0].avoid).toEqual(['onion'])
    if (applied === null) throw new Error('not applied')
    expect(h.a.undoAnswer(applied.undo)).toBe(true)
    expect(meal(h.data(), 'spag')?.name).toBe('Spaghetti bolognese')
    expect(meal(h.data(), 'soup')?.deleted).toBe(true)
    expect(h.data().extras?.[0].deleted).toBe(true)
    expect(h.data().prefs?.[0].deleted).toBe(true)
    expect(h.data().likes?.[0].deleted).toBe(true)
    expect(h.data().shops?.[0].deleted).toBe(true)
    expect(h.data().meals.filter((m: Meal) => m.deleted !== true)).toHaveLength(start.meals.filter((m: Meal) => m.deleted !== true).length)
    expect(h.a.applyAnswer('{"meals": "lots"}')).toBeNull()
    expect(h.message()).toBe('This file is not a Menu planner backup.')
  })
  it('apply-answer: a week the answer leaves alone is not a change, and keeps its times', () => {
    const start = sampleData()
    start.weeks = start.weeks.map((w) => ({ ...w, changed: { start: '2027-01-01T00:00:00.000Z' } }))
    const h = harness(start)
    expect(h.a.applyAnswer(exportJson(start))?.count).toBe(0)
    expect(h.data().weeks).toEqual(start.weeks)
  })
  it('apply-answer: pages are never touched', () => {
    const page = { id: 'pg1', updatedAt: NOW.toISOString(), name: 'Mine', html: '<html></html>', savedOn: '2027-01-03' }
    const h = harness({ ...sampleData(), pages: [page] })
    const applied = h.a.applyAnswer(exportJson(sampleData()))
    expect(applied?.count).toBe(0)
    expect(h.data().pages).toEqual([page])
    if (applied !== null) h.a.undoAnswer(applied.undo)
    expect(h.data().pages).toEqual([page])
  })
  it('pages', () => {
    const h = harness()
    const html = '<!DOCTYPE html><html><body>Hi</body></html>'
    expect(h.a.savePage('  My chart ', html)).toBe(true)
    expect(h.data().pages).toEqual([{ id: 'id1', updatedAt: NOW.toISOString(), name: 'My chart', html, savedOn: '2027-01-03' }])
    expect(h.a.renamePage('id1', 'Week chart')).toBe(true)
    expect(h.data().pages?.[0].name).toBe('Week chart')
    expect(h.a.renamePage('id1', '  ')).toBe(false)
    expect(h.message()).toBe('Give the page a name.')
    expect(h.a.savePage('', html)).toBe(false)
    expect(h.a.deletePage('id1')).toBe(true)
    expect(h.data().pages?.[0].deleted).toBe(true)
    expect(h.a.deletePage('id1')).toBe(false)
    expect(h.message()).toBe('That page no longer exists.')
  })
})
