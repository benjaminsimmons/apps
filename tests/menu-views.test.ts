import { describe, expect, it } from 'vitest'
import { emptyMenu, type MenuData } from '../src/menu/types.ts'
import { favouritesFirst, ingredientFacts, knownShops, liveMeals, planDays, weekItems } from '../src/menu/views.ts'
import { ing, sampleData, sampleMeal, sampleWeek } from './menu-fixtures.ts'

const dated = (): MenuData => ({ ...sampleData(), weeks: [sampleWeek({ bestBefore: { 'chicken thigh': '2027-01-05', 'cos lettuce': '2027-01-05' } })] })

describe('menu views', () => {
  it('imports', () => {
    expect(planDays(sampleData())[0].label).toBe('Mon 4 Jan')
  })
  it('live-meals', () => {
    const d = sampleData()
    d.meals[0] = { ...d.meals[0], deleted: true }
    d.meals.push(sampleMeal('a', 'apple crumble', []))
    expect(liveMeals(d).map((m) => m.name)).toEqual(['apple crumble', 'Chicken salad', 'Chicken stir-fry', 'Fish and chips', 'Homemade pizza'])
  })
  it('favourites-first', () => {
    const meals = liveMeals(sampleData()).map((m) => (m.id === 'pizza' || m.id === 'fish' ? { ...m, favourite: true } : m))
    expect(favouritesFirst(meals).map((m) => m.name)).toEqual(['Fish and chips', 'Homemade pizza', 'Chicken salad', 'Chicken stir-fry', 'Spaghetti bolognese'])
    expect(favouritesFirst(liveMeals(sampleData())).map((m) => m.id)).toEqual(liveMeals(sampleData()).map((m) => m.id))
  })
  it('plan-days', () => {
    const days = planDays(dated())
    expect(days.map((d) => [d.date, d.label, d.meal.id, d.useBy, d.late])).toEqual([
      ['2027-01-04', 'Mon 4 Jan', 'spag', null, false],
      ['2027-01-05', 'Tue 5 Jan', 'stirfry', '2027-01-05', false],
      ['2027-01-06', 'Wed 6 Jan', 'salad', '2027-01-05', true],
      ['2027-01-07', 'Thu 7 Jan', 'fish', null, false],
    ])
    expect(planDays(emptyMenu())).toEqual([])
    const gone = sampleData()
    gone.meals[1] = { ...gone.meals[1], deleted: true }
    expect(planDays(gone).map((d) => [d.date, d.meal.id])).toEqual([['2027-01-04', 'spag'], ['2027-01-05', 'salad'], ['2027-01-06', 'fish']])
  })
  it('week-items', () => {
    const items = weekItems(dated())
    expect(items.map((i) => i.key)).toEqual([
      'beef mince', 'spaghetti', 'tinned tomato', 'chicken thigh', 'broccoli', 'rice', 'cos lettuce', 'cherry tomato', 'frozen fish fillet', 'oven chip',
    ])
    expect(items[3]).toEqual({ key: 'chicken thigh', name: 'Chicken thighs', date: '2027-01-05' })
    expect(items[0]).toEqual({ key: 'beef mince', name: 'Beef mince', date: '' })
    expect(weekItems(emptyMenu())).toEqual([])
  })
  it('shops', () => {
    const d = sampleData()
    d.meals.push(sampleMeal('x', 'Extra', [ing('x1', 'Bread', '', 'bakers delight', 'bakery'), ing('x2', 'Milk', '', 'coles', 'dairy')]))
    d.meals.push(sampleMeal('y', 'Gone', [ing('y1', 'Fish', '', 'Fish market', 'fish')], { deleted: true }))
    expect(knownShops(d)).toEqual(['ALDI', 'bakers delight', 'Coles'])
    expect(knownShops(emptyMenu())).toEqual([])
  })
  it('facts', () => {
    expect(ingredientFacts({ amount: '500 g', shop: 'ALDI', aisle: 'meat' })).toBe('500 g · ALDI · Meat')
    expect(ingredientFacts({ amount: '', shop: '', aisle: 'veg' })).toBe('Any shop · Fruit and veg')
  })
})
