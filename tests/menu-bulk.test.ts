import { describe, expect, it } from 'vitest'
import { BULK_UNREADABLE, MAX_BULK, applyBulk, bulkPrompt, describeBulk, parseBulk, startsTicked, undoBulk, type MenuBulkAction } from '../src/menu/bulk.ts'
import { setPrefs } from '../src/menu/prefs.ts'
import { MenuError, type Ingredient, type Meal } from '../src/menu/types.ts'
import { NOW, sampleData } from './menu-fixtures.ts'

const LATER = new Date('2027-01-05T09:00:00.000Z')
const ids = (): () => string => { let n = 0; return () => 'n' + String(++n) }
const unreadable = (reply: string): void => {
  try { parseBulk(reply, sampleData()) } catch (e) { expect(e instanceof MenuError).toBe(true); expect((e as Error).message).toBe(BULK_UNREADABLE); return }
  throw new Error('expected BULK_UNREADABLE')
}

describe('menu bulk', () => {
  it('prompt', () => {
    const data = setPrefs(sampleData(), { avoid: ['onion'], allergies: [], level: 'normal' }, NOW)
    const lines = bulkPrompt('  make everything vegetarian ', data).split('\n')
    expect(lines[0]).toBe("You help change a household's saved meals in Menu planner. Reply with only a JSON array of changes, no other text.")
    expect(lines.filter((l: string) => l.startsWith('{"kind": '))).toHaveLength(7)
    expect(lines).toContain('Give at most 50 changes. Use only the ids below. If nothing should change, reply [].')
    expect(lines).toContain('They do not eat: onion. Leave these out.')
    expect(bulkPrompt('x', setPrefs(data, { avoid: ['onion'], allergies: [], level: 'normal', likes: 'low carb' }, NOW)).split('\n'))
      .toContain('Their preferences, in their own words: "low carb". Follow these where you can, but never against the allergies or the foods they do not eat.')
    expect(lines).toContain("This week's meals, in order: Spaghetti bolognese, Chicken stir-fry, Chicken salad, Fish and chips.")
    const meals = JSON.parse(lines[lines.indexOf('The meals:') + 1]) as { id: string; ingredients: { id: string }[]; recipe: string }[]
    expect(meals.map((m) => m.id)).toContain('pizza')
    expect(meals.find((m) => m.id === 'spag')?.ingredients.map((i) => i.id)).toEqual(['s1', 's2', 's3'])
    expect(meals[0].recipe).toBe('')
    expect(lines.slice(-2)).toEqual(['What they asked for:', 'make everything vegetarian'])
  })
  it('parse', () => {
    const reply = 'Sure:\n```json\n' + JSON.stringify([
      { kind: 'addMeal', name: ' Veggie curry ', ingredients: [{ name: 'Chickpeas', amount: '2 tins', shop: 'ALDI', aisle: 'pantry' }, { name: '' }, { name: 'Spinach', aisle: 'garden' }], recipe: 'Simmer.' },
      { kind: 'renameMeal', meal: 'spag', name: 'Veggie bolognese' },
      { kind: 'deleteMeal', meal: 'fish' },
      { kind: 'addIngredient', meal: 'pizza', ingredient: { name: 'Basil' } },
      { kind: 'changeIngredient', meal: 'spag', ingredient: 's1', to: { name: 'Lentils', amount: '1 tin', shop: 'ALDI', aisle: 'pantry' } },
      { kind: 'removeIngredient', meal: 'stirfry', ingredient: 'c1' },
      { kind: 'setRecipe', meal: 'pizza', recipe: ' Bake it. ' },
      { kind: 'deleteMeal', meal: 'nope' },
      { kind: 'removeIngredient', meal: 'spag', ingredient: 'c1' },
      { kind: 'renameMeal', meal: 'spag', name: '' },
      { kind: 'fly' },
      'text',
    ]) + '\n```'
    const found = parseBulk(reply, sampleData())
    expect(found).toEqual([
      { kind: 'addMeal', name: 'Veggie curry', ingredients: [{ name: 'Chickpeas', amount: '2 tins', shop: 'ALDI', aisle: 'pantry' }, { name: 'Spinach', amount: '', shop: '', aisle: 'other' }], recipe: 'Simmer.' },
      { kind: 'renameMeal', meal: 'spag', name: 'Veggie bolognese' },
      { kind: 'deleteMeal', meal: 'fish' },
      { kind: 'addIngredient', meal: 'pizza', ingredient: { name: 'Basil', amount: '', shop: '', aisle: 'other' } },
      { kind: 'changeIngredient', meal: 'spag', ingredient: 's1', to: { name: 'Lentils', amount: '1 tin', shop: 'ALDI', aisle: 'pantry' } },
      { kind: 'removeIngredient', meal: 'stirfry', ingredient: 'c1' },
      { kind: 'setRecipe', meal: 'pizza', recipe: 'Bake it.' },
    ])
    expect(parseBulk('[]', sampleData())).toEqual([])
    expect(parseBulk(JSON.stringify([{ kind: 'addMeal', name: 'Soup' }]), sampleData())).toEqual([{ kind: 'addMeal', name: 'Soup', ingredients: [] }])
    const many = JSON.stringify(Array.from({ length: 60 }, (_, i) => ({ kind: 'addMeal', name: 'Meal ' + i })))
    expect(parseBulk(many, sampleData())).toHaveLength(MAX_BULK)
    unreadable('No changes needed.')
    unreadable('[not json]')
    unreadable('{"kind": "deleteMeal"} ]')
  })
  it('describe and tick', () => {
    const d = sampleData()
    const say = (a: MenuBulkAction): string => describeBulk(a, d)
    expect(say({ kind: 'addMeal', name: 'Soup', ingredients: [{ name: 'Leek', amount: '', shop: '', aisle: 'veg' }], recipe: 'Boil.' })).toBe('Add the meal "Soup" with 1 ingredient and its recipe')
    expect(say({ kind: 'addMeal', name: 'Soup', ingredients: [] })).toBe('Add the meal "Soup" with 0 ingredients')
    expect(say({ kind: 'renameMeal', meal: 'spag', name: 'Spag bol' })).toBe('Rename "Spaghetti bolognese" to "Spag bol"')
    expect(say({ kind: 'deleteMeal', meal: 'fish' })).toBe('Delete the meal "Fish and chips"')
    expect(say({ kind: 'addIngredient', meal: 'pizza', ingredient: { name: 'Basil', amount: '1 bunch', shop: '', aisle: 'veg' } })).toBe('Add Basil (1 bunch) to "Homemade pizza"')
    expect(say({ kind: 'changeIngredient', meal: 'spag', ingredient: 's1', to: { name: 'Lentils', amount: '', shop: '', aisle: 'pantry' } })).toBe('Change Beef mince in "Spaghetti bolognese" to Lentils')
    expect(say({ kind: 'removeIngredient', meal: 'stirfry', ingredient: 'c1' })).toBe('Remove Chicken thighs from "Chicken stir-fry"')
    expect(say({ kind: 'setRecipe', meal: 'pizza', recipe: 'x' })).toBe('Write a new recipe for "Homemade pizza"')
    expect(startsTicked({ kind: 'deleteMeal', meal: 'fish' })).toBe(false)
    expect(startsTicked({ kind: 'removeIngredient', meal: 'stirfry', ingredient: 'c1' })).toBe(false)
    expect(startsTicked({ kind: 'setRecipe', meal: 'pizza', recipe: 'x' })).toBe(true)
  })
  it('apply', () => {
    const before = sampleData()
    const after = applyBulk(before, [
      { kind: 'addMeal', name: 'Soup', ingredients: [{ name: 'Leek', amount: '2', shop: '', aisle: 'veg' }], recipe: 'Boil.' },
      { kind: 'renameMeal', meal: 'spag', name: 'Spag bol' },
      { kind: 'deleteMeal', meal: 'fish' },
      { kind: 'addIngredient', meal: 'pizza', ingredient: { name: 'Basil', amount: '', shop: '', aisle: 'veg' } },
      { kind: 'changeIngredient', meal: 'spag', ingredient: 's1', to: { name: 'Lentils', amount: '1 tin', shop: 'ALDI', aisle: 'pantry' } },
      { kind: 'removeIngredient', meal: 'stirfry', ingredient: 'c1' },
      { kind: 'setRecipe', meal: 'pizza', recipe: 'Bake it.' },
    ], ids(), NOW)
    const meal = (id: string) => after.meals.find((m: Meal) => m.id === id)
    expect(meal('n1')).toMatchObject({ name: 'Soup', recipe: 'Boil.', ingredients: [{ id: 'n2', name: 'Leek' }] })
    expect(meal('spag')?.name).toBe('Spag bol')
    expect(meal('spag')?.ingredients[0]).toMatchObject({ id: 's1', name: 'Lentils', aisle: 'pantry' })
    expect(meal('fish')?.deleted).toBe(true)
    expect(meal('pizza')?.ingredients.at(-1)).toMatchObject({ id: 'n3', name: 'Basil' })
    expect(meal('pizza')?.recipe).toBe('Bake it.')
    expect(meal('stirfry')?.ingredients.map((i: Ingredient) => i.id)).toEqual(['c2', 'c3'])
    expect(before.meals.find((m) => m.id === 'spag')?.name).toBe('Spaghetti bolognese')
    expect(() => applyBulk(sampleData(), [{ kind: 'renameMeal', meal: 'spag', name: 'Chicken salad' }], ids(), NOW)).toThrow(MenuError)
  })
  it('undo', () => {
    const before = sampleData()
    const after = applyBulk(before, [
      { kind: 'addMeal', name: 'Soup', ingredients: [] },
      { kind: 'renameMeal', meal: 'spag', name: 'Spag bol' },
      { kind: 'deleteMeal', meal: 'fish' },
    ], ids(), NOW)
    const back = undoBulk({ before, after }, after, LATER)
    const meal = (id: string) => back.meals.find((m: Meal) => m.id === id)
    expect(meal('spag')).toEqual({ ...before.meals.find((m) => m.id === 'spag'), updatedAt: LATER.toISOString() })
    expect(meal('fish')?.deleted).toBeUndefined()
    expect(meal('fish')?.updatedAt).toBe(LATER.toISOString())
    expect(meal('n1')).toMatchObject({ name: 'Soup', deleted: true, updatedAt: LATER.toISOString() })
    expect(meal('pizza')).toEqual(before.meals.find((m) => m.id === 'pizza'))
    expect(back.weeks[0].mealIds).toEqual(before.weeks[0].mealIds)
  })
})
