import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { menuActions, type MenuActions } from '../src/menu/actions.ts'
import { deleteMeal } from '../src/menu/meals.ts'
import { exportJson } from '../src/menu/transfer.ts'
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
    for (const name of ['addMeal', 'renameMeal', 'setRecipe', 'deleteMeal', 'addIngredient', 'updateIngredient', 'deleteIngredient', 'startWeek', 'togglePick', 'moveMeal', 'recordDates', 'sortWeek', 'addSuggestedMeal', 'setPrefs', 'addExtra', 'updateExtra', 'deleteExtra', 'addExtraToWeek', 'removeExtraFromWeek', 'toggleHave', 'applyBulk', 'undoBulk']) {
      expect(source, name).toContain(name + ' as ' + name + 'Data')
    }
    const froms = [...source.matchAll(/ from '([^']+)'/g)].map((m) => m[1])
    expect([...new Set(froms)].sort()).toEqual(['./bulk.ts', './extras.ts', './meals.ts', './prefs.ts', './suggest.ts', './transfer.ts', './types.ts', './useMenu.ts', './week.ts'])
    const h = harness()
    expect(h.a.togglePick('pizza')).toBe(true)
    expect(h.data().weeks[0].mealIds).toContain('pizza')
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
    expect(h.a.recordDates([{ key: 'oven chip', date: '2027-01-04' }])).toBe(true)
    expect(h.data().weeks[0].mealIds[0]).toBe('fish')
    expect(h.a.deleteMeal('fish')).toBe(true)
    expect(meal(h.data(), 'fish')?.deleted).toBe(true)
    expect(h.a.startWeek('2027-01-11')).toBe(true)
    expect(h.data().weeks[0]).toMatchObject({ start: '2027-01-11', mealIds: [] })
    expect(h.a.startWeek('soon')).toBe(false)
    expect(h.message()).toBe('Pick the first day of the week.')
  })
  it('restore', () => {
    const backup = sampleData()
    backup.meals.push(sampleMeal('gone', 'Gone', [], { deleted: true }))
    const h = harness(emptyMenu())
    expect(h.a.restore(exportJson(backup))).toBe(5)
    expect(h.data().meals).toHaveLength(6)
    expect(h.data().weeks).toHaveLength(1)
    expect(h.a.restore('junk')).toBeNull()
    expect(h.message()).toBe('This file is not a Menu planner backup.')
  })
  it('restore-wins', () => {
    const h = harness(deleteMeal(sampleData(), 'spag', NOW))
    expect(h.a.restore(exportJson(sampleData()))).toBe(5)
    expect(meal(h.data(), 'spag')?.deleted).toBeUndefined()
    expect(h.data().weeks[0].mealIds).toEqual(['spag', 'stirfry', 'salad', 'fish'])
  })
  it('restore-replaces', () => {
    const flags: (boolean | undefined)[] = []
    let data = emptyMenu()
    const run = (change: Change, replaceUnreadable?: boolean): boolean => { flags.push(replaceUnreadable); data = change(data, NOW); return true }
    const a = menuActions(run, () => 'x')
    expect(a.restore(exportJson(sampleData()))).toBe(5)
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
})
