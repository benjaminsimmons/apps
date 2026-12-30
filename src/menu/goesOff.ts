/** Which food is worth a best-before date: only what goes off within the week and so changes the plan
 * ("Menu planner: best-before dates only for food that goes off quickly"). */
import { likelyAisle } from './aisleWords.ts'
import { nameWords } from './match.ts'
import type { Aisle, Ingredient } from './types.ts'

const padded = (name: string): string => ' ' + nameWords(name).join(' ') + ' '
const list = (words: string): string[] => words.split(', ').map(padded)

/** Words that say food keeps, even from the meat or fish aisle. */
const KEEPS = list('frozen, tinned, canned, dried, stock, paste, powder, salami, prosciutto, pancetta, chorizo, jerky, smoked, dressing, cream of tartar, cream cracker')
/** Food outside the meat and fish aisles that goes off within the week. */
const QUICK = list('milk, cream, yoghurt, yogurt, ricotta, mascarpone, bocconcini, tofu, hummus, houmous, salad, lettuce, rocket, spinach, bean sprout')

/** Whether food of this name, from this aisle, usually goes off within the week. */
export function goesOffSoon(name: string, aisle: Aisle): boolean {
  const words = padded(name)
  const place = likelyAisle(name)
  const has = (all: string[]): boolean => all.some((w) => words.includes(w))
  if (has(KEEPS)) return false
  // The aisle the person chose wins over a word such as "honey" in "Honey soy chicken".
  if (aisle === 'meat' || aisle === 'fish') return true
  if ([aisle, place].some((a) => a === 'frozen' || a === 'pantry')) return false
  return place === 'meat' || place === 'fish' || has(QUICK)
}

/** Whether the ingredient's best-before date is asked for: as the person set it, else as its name and aisle say. */
export function checksDate(i: Pick<Ingredient, 'name' | 'aisle' | 'checkDate'>): boolean {
  return i.checkDate ?? goesOffSoon(i.name, i.aisle)
}

/** The ingredient with "Check its date" as given, kept only when it is not what its name and aisle already say. */
export function withCheck(i: Ingredient, checkDate: boolean | undefined): Ingredient {
  return checkDate === undefined || checkDate === goesOffSoon(i.name, i.aisle) ? i : { ...i, checkDate }
}
