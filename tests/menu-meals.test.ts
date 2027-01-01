import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { MEAL_NAME_BLANK, MEAL_NAME_LONG, MEAL_NAME_TAKEN, NO_MEAL, RECIPE_LONG, setRecipe, setFavourite, addIngredient, addMeal, deleteIngredient, deleteMeal, renameMeal, updateIngredient } from '../src/menu/meals.ts'
import { INGREDIENT_BLANK, NO_INGREDIENT, blankIngredient } from '../src/menu/ingredients.ts'
import { MenuError, type Meal, type MenuData } from '../src/menu/types.ts'
import { NOW, STAMP, sampleData } from './menu-fixtures.ts'

const fails = (f: () => unknown, message: string): void => {
  try { f() } catch (e) {
    expect(e instanceof MenuError).toBe(true)
    expect((e as Error).message).toBe(message)
    return
  }
  throw new Error('expected a MenuError: ' + message)
}
const meal = (d: MenuData, id: string): Meal | undefined => d.meals.find((m: Meal) => m.id === id)
const input = { name: ' Garlic ', amount: ' 1 bulb ', shop: ' ALDI ', aisle: 'veg' as const }

describe('menu meals', () => {
  it('imports', () => {
    const source = readFileSync(fileURLToPath(new URL('../src/menu/meals.ts', import.meta.url)), 'utf8')
    const imports = source.split('\n').filter((l) => l.startsWith('import '))
    expect(imports).toContain("import { touch } from '../shared/records.ts'")
    expect(imports).toContain("import { MenuError } from './types.ts'")
    for (const line of imports) expect(line).toMatch(/from '(\.\.\/shared\/records|\.\/types|\.\/ingredients|\.\/weekLists|\.\/plans)\.ts'$/)
  })
  it('blank', () => {
    expect(blankIngredient()).toEqual({ name: '', amount: '', shop: '', aisle: 'veg' })
    expect(blankIngredient()).not.toBe(blankIngredient())
  })
  it('check-name', () => {
    const d = sampleData()
    fails(() => addMeal(d, '   ', NOW, 'x'), MEAL_NAME_BLANK)
    fails(() => addMeal(d, 'x'.repeat(101), NOW, 'x'), MEAL_NAME_LONG)
    expect(addMeal(d, 'x'.repeat(100), NOW, 'x').meals).toHaveLength(6)
    fails(() => addMeal(d, 'chicken SALAD', NOW, 'x'), MEAL_NAME_TAKEN)
    fails(() => renameMeal(d, 'spag', 'Chicken salad', NOW), MEAL_NAME_TAKEN)
    expect(meal(renameMeal(d, 'spag', 'SPAGHETTI BOLOGNESE', NOW), 'spag')?.name).toBe('SPAGHETTI BOLOGNESE')
    fails(() => renameMeal(d, 'spag', '', NOW), MEAL_NAME_BLANK)
    const gone = deleteMeal(d, 'salad', NOW)
    expect(addMeal(gone, 'Chicken salad', NOW, 'x').meals).toHaveLength(6)
  })
  it('add-meal', () => {
    const d = sampleData()
    const r = addMeal(d, '  Tacos ', NOW, 'tacos')
    expect(r.meals.at(-1)).toEqual({ id: 'tacos', name: 'Tacos', ingredients: [], updatedAt: NOW.toISOString() })
    expect(d.meals).toHaveLength(5)
  })
  it('by-id', () => {
    const d = deleteMeal(sampleData(), 'spag', NOW)
    fails(() => renameMeal(d, 'spag', 'Again', NOW), NO_MEAL)
    fails(() => renameMeal(d, 'nope', 'Again', NOW), NO_MEAL)
    fails(() => deleteMeal(d, 'spag', NOW), NO_MEAL)
    fails(() => addIngredient(d, 'spag', input, NOW, 'n'), NO_MEAL)
    fails(() => updateIngredient(d, 'spag', 's1', input, NOW), NO_MEAL)
    fails(() => deleteIngredient(d, 'spag', 's1', NOW), NO_MEAL)
    fails(() => addIngredient(d, 'spag', { ...input, name: '' }, NOW, 'n'), NO_MEAL)
    const r = renameMeal(d, 'fish', 'Fish night', NOW)
    expect(meal(r, 'fish')?.name).toBe('Fish night')
    expect(meal(r, 'stirfry')?.name).toBe('Chicken stir-fry')
    expect(meal(r, 'spag')?.name).toBe('Spaghetti bolognese')
  })
  it('rename', () => {
    const r = renameMeal(sampleData(), 'pizza', '  Pizza night ', NOW)
    expect(meal(r, 'pizza')).toMatchObject({ name: 'Pizza night', updatedAt: NOW.toISOString() })
    expect(meal(r, 'fish')?.updatedAt).toBe(STAMP)
  })
  it('delete-meal', () => {
    const r = deleteMeal(sampleData(), 'stirfry', NOW)
    expect(meal(r, 'stirfry')).toMatchObject({ deleted: true, updatedAt: NOW.toISOString() })
    expect(r.weeks[0].mealIds).toEqual(['spag', 'salad', 'fish'])
    expect(r.weeks[0].updatedAt).toBe(NOW.toISOString())
    const p = deleteMeal(sampleData(), 'pizza', NOW)
    expect(p.weeks[0].mealIds).toEqual(['spag', 'stirfry', 'salad', 'fish'])
    expect(p.weeks[0].updatedAt).toBe(STAMP)
  })
  it('tidy', () => {
    const r = addIngredient(sampleData(), 'pizza', input, NOW, 'p3')
    expect(meal(r, 'pizza')?.ingredients.at(-1)).toEqual({ id: 'p3', name: 'Garlic', amount: '1 bulb', shop: 'ALDI', aisle: 'veg' })
    fails(() => addIngredient(sampleData(), 'pizza', { ...input, name: '  ' }, NOW, 'p3'), INGREDIENT_BLANK)
    fails(() => updateIngredient(sampleData(), 'pizza', 'p1', { ...input, name: '' }, NOW), INGREDIENT_BLANK)
  })
  it('add-ingredient', () => {
    const d = sampleData()
    const r = addIngredient(d, 'fish', { name: 'Peas', amount: '', shop: '', aisle: 'frozen' }, NOW, 'f3')
    expect(meal(r, 'fish')?.ingredients.map((i) => i.name)).toEqual(['Frozen fish fillets', 'Oven chips', 'Peas'])
    expect(meal(r, 'fish')?.updatedAt).toBe(NOW.toISOString())
    expect(meal(d, 'fish')?.ingredients).toHaveLength(2)
  })
  it('update-ingredient', () => {
    const r = updateIngredient(sampleData(), 'spag', 's2', { name: 'Penne', amount: '500 g', shop: 'Coles', aisle: 'pantry' }, NOW)
    expect(meal(r, 'spag')?.ingredients[1]).toEqual({ id: 's2', name: 'Penne', amount: '500 g', shop: 'Coles', aisle: 'pantry' })
    expect(meal(r, 'spag')?.ingredients.map((i) => i.id)).toEqual(['s1', 's2', 's3'])
    expect(meal(r, 'spag')?.updatedAt).toBe(NOW.toISOString())
    fails(() => updateIngredient(sampleData(), 'spag', 'nope', { ...input, name: '' }, NOW), NO_INGREDIENT)
  })
  it('delete-ingredient', () => {
    const r = deleteIngredient(sampleData(), 'spag', 's2', NOW)
    expect(meal(r, 'spag')?.ingredients.map((i) => i.id)).toEqual(['s1', 's3'])
    expect(meal(r, 'spag')?.updatedAt).toBe(NOW.toISOString())
    fails(() => deleteIngredient(sampleData(), 'spag', 'c1', NOW), NO_INGREDIENT)
  })
  it('favourite', () => {
    const d = sampleData()
    const later = new Date(NOW.getTime() + 60_000)
    const on = setFavourite(d, 'pizza', true, later)
    expect(on.meals.find((m: Meal) => m.id === 'pizza')).toMatchObject({ favourite: true, updatedAt: later.toISOString() })
    expect(d.meals.find((m: Meal) => m.id === 'pizza')?.favourite).toBeUndefined()
    const off = setFavourite(on, 'pizza', false, later).meals.find((m: Meal) => m.id === 'pizza')
    expect(off !== undefined && 'favourite' in off, 'left out when not a favourite').toBe(false)
    expect(setFavourite(d, 'pizza', false, later), 'no change: the same data').toBe(d)
    fails(() => setFavourite(d, 'gone', true, NOW), NO_MEAL)
  })
  it('recipe', () => {
    const d = sampleData()
    const r = setRecipe(d, 'pizza', '\n  Heat the oven.\nTop the bases.  \n\n', NOW)
    const pizza = r.meals.find((m: Meal) => m.id === 'pizza')
    expect(pizza?.recipe).toBe('Heat the oven.\nTop the bases.')
    expect(pizza?.updatedAt).toBe(NOW.toISOString())
    expect(r.meals.filter((m: Meal) => m.id !== 'pizza')).toEqual(d.meals.filter((m: Meal) => m.id !== 'pizza'))
    const cleared = setRecipe(r, 'pizza', '   ', NOW).meals.find((m: Meal) => m.id === 'pizza')
    expect(cleared !== undefined && 'recipe' in cleared).toBe(false)
    fails(() => setRecipe(d, 'pizza', 'x'.repeat(10001), NOW), RECIPE_LONG)
    fails(() => setRecipe(d, 'gone', 'x', NOW), NO_MEAL)
  })
})
