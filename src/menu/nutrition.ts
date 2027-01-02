import { touch } from '../shared/records.ts'
import { isObject, objectIn } from '../shared/replyJson.ts'
import { findMeal } from './meals.ts'
import { ingredientsText } from './recipe.ts'
import { MenuError, type Meal, type MenuData, type Nutrition } from './types.ts'

export const NUTRITION_RANGE = 'Enter each nutrition number as 0 to 9,999, or leave it blank.'
export const NUTRITION_NOTHING = 'Gemini did not give any nutrition numbers. Try again.'
const MOST = 9999

/** The numbers a meal can have, in the order they are shown and saved. */
export const NUTRITION_FIELDS: { key: keyof Nutrition; name: string; unit: string }[] = [
  { key: 'calories', name: 'Calories', unit: 'kcal' },
  { key: 'protein', name: 'Protein', unit: 'g' },
  { key: 'carbs', name: 'Carbs', unit: 'g' },
  { key: 'fibre', name: 'Fibre', unit: 'g' },
]

const inRange = (value: unknown): value is number => typeof value === 'number' && value >= 0 && value <= MOST

const rounded = (value: number): number => Math.round(value * 10) / 10

/** Puts the numbers together in the order above, leaving out any that `read` has none for. */
export function nutritionFrom(read: (key: keyof Nutrition) => number | undefined): Nutrition {
  const nutrition: Nutrition = {}
  for (const { key } of NUTRITION_FIELDS) {
    const value = read(key)
    if (value !== undefined) nutrition[key] = value
  }
  return nutrition
}

/** Whether a value from a file is nutrition the app can use. */
export function isNutrition(value: unknown): value is Nutrition {
  return isObject(value) && NUTRITION_FIELDS.every(({ key }) => value[key] === undefined || inRange(value[key]))
}

/** Saves a meal's numbers for one serving in place of those it had; none at all removes them. */
export function setNutrition(data: MenuData, id: string, nutrition: Nutrition, now: Date): MenuData {
  const meal = findMeal(data, id)
  if (!isNutrition(nutrition)) throw new MenuError(NUTRITION_RANGE)
  const saved = nutritionFrom((key) => {
    const value = nutrition[key]
    return value === undefined ? undefined : rounded(value)
  })
  const updated: Meal = touch({ ...meal, nutrition: saved }, now)
  if (Object.keys(saved).length === 0) delete updated.nutrition
  return { ...data, meals: data.meals.map((m) => (m === meal ? updated : m)) }
}

/** The words sent to Gemini. The amounts are as typed, for `serves` people, so "Cook for" plays no part. */
export function nutritionPrompt(meal: Pick<Meal, 'name' | 'ingredients' | 'recipe' | 'serves'>): string {
  return [
    'Estimate the nutrition in one serving of this home-cooked meal. Reply with only a JSON object, no other text, in this shape:',
    '{"calories": kilocalories, "protein": grams, "carbs": grams, "fibre": grams}',
    'Give each as a plain number for one serving, not for the whole meal.',
    'The meal: ' + meal.name,
    meal.ingredients.length > 0 ? 'Its ingredients, for the whole meal: ' + ingredientsText(meal) + '.' : 'No ingredients are listed, so go by what this meal usually has.',
    meal.serves === undefined ? 'How many it serves is not given, so judge how many servings it makes.' : 'It serves ' + meal.serves + '.',
    ...(meal.recipe === undefined ? [] : ['The recipe:', meal.recipe]),
  ].join('\n')
}

/** The numbers in Gemini's reply that can be used, or null when there are none. */
export function parseNutritionReply(reply: string): Nutrition | null {
  const value = objectIn(reply)
  if (value === null) return null
  const found = nutritionFrom((key) => {
    const number = value[key]
    return inRange(number) ? rounded(number) : undefined
  })
  return Object.keys(found).length === 0 ? null : found
}
