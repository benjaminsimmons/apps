import { planChoice, setPlan } from '../src/menu/planSettings.ts'
import type { Aisle, Ingredient, Meal, MenuData, Slot, Week } from '../src/menu/types.ts'

/** Made-up sample data for the Menu planner tests. */
export const NOW = new Date('2027-01-03T09:00:00.000Z')
export const STAMP = '2027-01-01T00:00:00.000Z'

export function ing(id: string, name: string, amount: string, shop: string, aisle: Aisle): Ingredient {
  return { id, name, amount, shop, aisle }
}

export function sampleMeal(id: string, name: string, ingredients: Ingredient[], over: Partial<Meal> = {}): Meal {
  return { id, name, ingredients, updatedAt: STAMP, ...over }
}

export function sampleWeek(over: Partial<Week> = {}): Week {
  return { id: 'this-week', start: '2027-01-04', mealIds: ['spag', 'stirfry', 'salad', 'fish'], bestBefore: {}, byHand: false, updatedAt: STAMP, ...over }
}

export function sampleMeals(): Meal[] {
  return [
    sampleMeal('spag', 'Spaghetti bolognese', [
      ing('s1', 'Beef mince', '500 g', 'ALDI', 'meat'),
      ing('s2', 'Spaghetti', '1 packet', 'ALDI', 'pantry'),
      ing('s3', 'Tinned tomatoes', '2 tins', 'ALDI', 'pantry'),
    ]),
    sampleMeal('stirfry', 'Chicken stir-fry', [
      ing('c1', 'Chicken thighs', '600 g', 'Coles', 'meat'),
      ing('c2', 'Broccoli', '1 head', 'ALDI', 'veg'),
      ing('c3', 'Rice', '', 'ALDI', 'pantry'),
    ]),
    sampleMeal('salad', 'Chicken salad', [
      ing('l1', 'Chicken thighs', '400 g', 'Coles', 'meat'),
      ing('l2', 'Cos lettuce', '1', 'ALDI', 'veg'),
      ing('l3', 'Cherry tomatoes', '250 g', 'ALDI', 'veg'),
    ]),
    sampleMeal('fish', 'Fish and chips', [
      ing('f1', 'Frozen fish fillets', '1 box', 'Coles', 'frozen'),
      ing('f2', 'Oven chips', '1 bag', 'Coles', 'frozen'),
    ]),
    sampleMeal('pizza', 'Homemade pizza', [
      ing('p1', 'Pizza bases', '2', 'Coles', 'bakery'),
      ing('p2', 'Cheese', '200 g', '', 'dairy'),
    ]),
  ]
}

export function sampleData(): MenuData {
  return { version: 1, meals: sampleMeals(), weeks: [sampleWeek()] }
}

/** The meals with every ingredient's "Check its best-before date" ticked, so any of them can be dated. */
export function checkAll(meals: Meal[]): Meal[] {
  return meals.map((m) => ({ ...m, ingredients: m.ingredients.map((i) => ({ ...i, checkDate: true })) }))
}

/** The meals of the day to plan, changed at once in every plan. */
export const setPlanned = (data: MenuData, slots: Slot[], now: Date): MenuData => setPlan(data, { ...planChoice(data), slots }, 'now', now)
