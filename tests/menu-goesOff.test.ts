import { describe, expect, it } from 'vitest'
import { applyBulk } from '../src/menu/bulk.ts'
import { checksDate, goesOffSoon } from '../src/menu/goesOff.ts'
import { addIngredient, updateIngredient } from '../src/menu/meals.ts'
import { parseSuggestReply, suggestPrompt } from '../src/menu/suggest.ts'
import { mealUseBy } from '../src/menu/order.ts'
import { exportJson, parseJson } from '../src/menu/transfer.ts'
import { weekItems } from '../src/menu/views.ts'
import type { Aisle } from '../src/menu/types.ts'
import { NOW, ing, sampleData, sampleMeal } from './menu-fixtures.ts'

// "Menu planner: best-before dates only for food that goes off quickly".
describe('goesOff', () => {
  it('soon: fresh meat, fish, milk and salad leaves', () => {
    const soon: [string, Aisle][] = [['Beef mince', 'meat'], ['Barramundi', 'fish'], ['Milk', 'dairy'], ['Bag of salad', 'veg'], ['Baby spinach', 'veg'],
      ['Greek yoghurt', 'dairy'], ['Ham', 'other'], ['Something from the butcher', 'meat'],
      ['Honey soy chicken', 'meat'], ['Peppercorn steak', 'meat'], ['Salt and pepper squid', 'fish']]
    for (const [name, aisle] of soon) expect(goesOffSoon(name, aisle), name).toBe(true)
  })
  it('keeps: loose vegetables, sauces, tins, frozen food and cured meat', () => {
    const keeps: [string, Aisle][] = [['Tomatoes', 'veg'], ['Cucumber', 'veg'], ['Red onion', 'veg'], ['Tomato ketchup', 'pantry'], ['Mustard', 'pantry'],
      ['Tuna', 'pantry'], ['Tinned tuna', 'fish'], ['Frozen fish fillets', 'frozen'], ['Peas', 'frozen'], ['Chicken stock', 'pantry'], ['Coconut milk', 'dairy'],
      ['Salami', 'meat'], ['Chicken stock', 'meat'], ['Frozen prawns', 'fish'], ['Salad dressing', 'veg'], ['Cream of tartar', 'other'], ['Cheese', 'dairy'], ['Bread', 'bakery']]
    for (const [name, aisle] of keeps) expect(goesOffSoon(name, aisle), name).toBe(false)
  })
  it('the person’s own choice wins, and is saved only when it differs', () => {
    const d = { ...sampleData(), meals: [sampleMeal('m', 'Salad', [])] }
    const add = (checkDate?: boolean) => addIngredient(d, 'm', { name: 'Cucumber', amount: '', shop: '', aisle: 'veg', checkDate }, NOW, 'c').meals[0].ingredients[0]
    expect(add()).not.toHaveProperty('checkDate')
    expect(add(false)).not.toHaveProperty('checkDate')
    expect(add(true).checkDate).toBe(true)
    expect(checksDate(add(true))).toBe(true)
    const on = addIngredient(d, 'm', { name: 'Cucumber', amount: '', shop: '', aisle: 'veg', checkDate: true }, NOW, 'c')
    expect(updateIngredient(on, 'm', 'c', { name: 'Cucumber', amount: '1', shop: '', aisle: 'veg', checkDate: false }, NOW).meals[0].ingredients[0]).not.toHaveProperty('checkDate')
    const bulk = applyBulk(on, [{ kind: 'changeIngredient', meal: 'm', ingredient: 'c', to: { name: 'Cucumber', amount: '2', shop: '', aisle: 'veg' } }], () => 'n', NOW)
    expect(bulk.meals[0].ingredients[0], 'a change by Gemini keeps it').toMatchObject({ amount: '2', checkDate: true })
  })
  it('the dates page and the week order leave out food with no date check', () => {
    const d = sampleData()
    d.meals[0] = sampleMeal('spag', 'Spaghetti bolognese', [{ ...ing('s1', 'Beef mince', '', '', 'meat'), checkDate: false }, { ...ing('s2', 'Basil', '', '', 'veg'), checkDate: true }])
    expect(weekItems(d).map((i) => i.key)).toEqual(['basil', 'chicken thigh', 'cos lettuce'])
    expect(mealUseBy(d.meals[0], { 'beef mince': '2027-01-04', basil: '2027-01-06' })).toBe('2027-01-06')
  })
  it('a file keeps the choice, and a wrong one is refused', () => {
    const d = sampleData()
    d.meals[0].ingredients[1].checkDate = true
    expect(parseJson(exportJson(d)).meals[0].ingredients[1].checkDate).toBe(true)
    expect(() => parseJson(exportJson(d).replace('"checkDate": true', '"checkDate": "yes"'))).toThrow()
  })
  it('Gemini says which suggested food goes off, and an unclear answer is left to the name', () => {
    expect(suggestPrompt('curry', 'summer', sampleData())).toContain('"goesOff": true when it goes off within a week')
    const reply = JSON.stringify([{ name: 'Curry', ingredients: [{ name: 'Paneer', aisle: 'dairy', goesOff: true }, { name: 'Lamb', aisle: 'meat', goesOff: 'maybe' }] }])
    expect(parseSuggestReply(reply, sampleData())![0].ingredients.map((i) => i.checkDate)).toEqual([true, undefined])
  })
})
