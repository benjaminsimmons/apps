import { describe, expect, it } from 'vitest'
import { ANY_SHOP, haveList, shoppingList, shoppingText, type ShopGroup, type ShoppingItem } from '../src/menu/shopping.ts'
import { emptyMenu, type MenuData } from '../src/menu/types.ts'
import { ing, sampleData, sampleMeal, sampleWeek } from './menu-fixtures.ts'

const names = (groups: ShopGroup[]): string[][] => groups.map((g) => [g.shop, ...g.aisles.map((a) => a.label + ': ' + a.items.map((i) => i.name).join(', '))])
const withPizza = (): MenuData => ({ ...sampleData(), weeks: [sampleWeek({ mealIds: ['spag', 'stirfry', 'salad', 'fish', 'pizza'] })] })

describe('menu shopping', () => {
  it('source', () => {
    expect(shoppingList(emptyMenu())).toEqual([])
    expect(shoppingList({ ...sampleData(), weeks: [sampleWeek({ mealIds: [] })] })).toEqual([])
    expect(names(shoppingList({ ...sampleData(), weeks: [sampleWeek({ mealIds: ['fish'] })] }))).toEqual([['Coles', 'Frozen: Frozen fish fillets, Oven chips']])
  })
  it('shops', () => {
    const d = withPizza()
    d.meals.push(sampleMeal('soup', 'Pumpkin soup', [ing('u1', 'Pumpkin', '1', 'aldi', 'veg'), ing('u2', 'Bread rolls', '4', 'Bakers Delight', 'bakery')]))
    d.weeks = [sampleWeek({ mealIds: ['pizza', 'soup', 'spag'] })]
    expect(shoppingList(d).map((g) => g.shop)).toEqual(['aldi', 'Bakers Delight', 'Coles', ANY_SHOP])
    expect(ANY_SHOP).toBe('Any shop')
  })
  it('aisles', () => {
    expect(names(shoppingList(sampleData()))).toEqual([
      ['ALDI', 'Fruit and veg: Broccoli, Cherry tomatoes, Cos lettuce', 'Meat: Beef mince', 'Pantry: Rice, Spaghetti, Tinned tomatoes'],
      ['Coles', 'Meat: Chicken thighs', 'Frozen: Frozen fish fillets, Oven chips'],
    ])
    const coles = shoppingList(withPizza()).find((g) => g.shop === 'Coles')
    expect(coles?.aisles.map((a) => a.aisle)).toEqual(['bakery', 'meat', 'frozen'])
  })
  it('merge', () => {
    const coles = shoppingList(sampleData())[1]
    expect(coles.aisles[0].items).toEqual([
      { key: 'chicken thigh', name: 'Chicken thighs', amounts: ['1000 g'], meals: ['Chicken stir-fry', 'Chicken salad'], days: ['2027-01-05', '2027-01-06'] },
    ])
    const rice = shoppingList(sampleData())[0].aisles[2].items[0]
    expect(rice).toEqual({ key: 'rice', name: 'Rice', amounts: [], meals: ['Chicken stir-fry'], days: ['2027-01-05'] })
    const d = sampleData()
    d.meals.push(sampleMeal('twice', 'Mince twice', [ing('t1', 'beef mince', '', 'ALDI', 'meat'), ing('t2', 'Beef mince', '1 kg', 'Coles', 'meat')]))
    d.weeks = [sampleWeek({ mealIds: ['spag', 'twice'] })]
    const list = shoppingList(d)
    expect(list[0].aisles[0].items).toEqual([{ key: 'beef mince', name: 'Beef mince', amounts: ['500 g'], meals: ['Spaghetti bolognese', 'Mince twice'], days: ['2027-01-04', '2027-01-05'] }])
    expect(list[1].aisles[0].items).toEqual([{ key: 'beef mince', name: 'Beef mince', amounts: ['1 kg'], meals: ['Mince twice'], days: ['2027-01-05'] }])
  })
  it('item-order', () => {
    const d = sampleData()
    d.meals.push(sampleMeal('veg', 'Veg box', [ing('v1', 'zucchini', '', 'ALDI', 'veg'), ing('v2', 'Avocado', '', 'ALDI', 'veg')]))
    d.weeks = [sampleWeek({ mealIds: ['veg', 'stirfry'] })]
    expect(shoppingList(d)[0].aisles[0].items.map((i) => i.name)).toEqual(['Avocado', 'Broccoli', 'zucchini'])
  })
  it('text', () => {
    expect(shoppingText([])).toBe('')
    expect(shoppingText(shoppingList(sampleData()))).toBe([
      'ALDI',
      '  Fruit and veg: Broccoli 1 head, Cherry tomatoes 250 g, Cos lettuce 1',
      '  Meat: Beef mince 500 g',
      '  Pantry: Rice, Spaghetti 1 packet, Tinned tomatoes 2 tins',
      '',
      'Coles',
      '  Meat: Chicken thighs 1000 g',
      '  Frozen: Frozen fish fillets 1 box, Oven chips 1 bag',
    ].join('\n'))
  })
  it('extras', () => {
    const d: MenuData = { ...sampleData(), extras: [
      { id: 'e1', updatedAt: '2027-01-01T00:00:00.000Z', name: 'Milk', shop: 'aldi', aisle: 'dairy' },
      { id: 'e2', updatedAt: '2027-01-01T00:00:00.000Z', name: 'Toilet paper', shop: '', aisle: 'other' },
      { id: 'e3', updatedAt: '2027-01-01T00:00:00.000Z', name: 'Gone', shop: '', aisle: 'other', deleted: true },
      { id: 'e4', updatedAt: '2027-01-01T00:00:00.000Z', name: 'Rice', shop: 'ALDI', aisle: 'pantry' },
    ], weeks: [sampleWeek({ extras: ['e2', 'e1', 'e3', 'e4'] })] }
    const groups = shoppingList(d)
    expect(names(groups)).toEqual([
      ['ALDI', 'Fruit and veg: Broccoli, Cherry tomatoes, Cos lettuce', 'Meat: Beef mince', 'Dairy and eggs: Milk', 'Pantry: Rice, Spaghetti, Tinned tomatoes'],
      ['Coles', 'Meat: Chicken thighs', 'Frozen: Frozen fish fillets, Oven chips'],
      [ANY_SHOP, 'Other: Toilet paper'],
    ])
    const items = groups.flatMap((g) => g.aisles.flatMap((a) => a.items))
    expect(items.find((i) => i.name === 'Milk')).toEqual({ key: 'milk', name: 'Milk', amounts: [], meals: [], days: [], extraId: 'e1' })
    expect(items.find((i) => i.name === 'Rice')).toEqual({ key: 'rice', name: 'Rice', amounts: [], meals: ['Chicken stir-fry'], days: ['2027-01-05'], extraId: 'e4' })
    expect('extraId' in (items.find((i) => i.name === 'Broccoli') ?? {})).toBe(false)
  })
  it('have', () => {
    const d: MenuData = { ...sampleData(), weeks: [sampleWeek({ have: ['rice', 'chicken thigh', 'beef mince'] })] }
    const left = names(shoppingList(d))
    expect(left[0]).toEqual(['ALDI', 'Fruit and veg: Broccoli, Cherry tomatoes, Cos lettuce', 'Pantry: Spaghetti, Tinned tomatoes'])
    expect(haveList(d).map((i: ShoppingItem) => i.name)).toEqual(['Beef mince', 'Chicken thighs', 'Rice'])
    expect(haveList(d).find((i: ShoppingItem) => i.name === 'Chicken thighs')?.amounts).toEqual(['1000 g'])
    expect(haveList(sampleData())).toEqual([])
  })
})
