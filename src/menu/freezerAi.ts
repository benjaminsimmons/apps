import { FREEZER_KINDS, type FreezerItem, type FreezerKind, type MenuData } from './types.ts'
import { NEW_ITEM, addFreezer, addFreezerIngredient, liveFreezer, type FreezerInput } from './freezer.ts'
import type { IngredientInput } from './ingredients.ts'
import { currentPrefs, prefsLines } from './prefs.ts'
import { INGREDIENT_SHAPE, ideasIn, readIngredients, shopLine } from './suggest.ts'
import { shopNames } from './shops.ts'

export const FREEZER_NOTHING = 'Gemini did not suggest anything new. Try asking another way.'
const MAX_IDEAS = 5

/** A snack or dessert Gemini suggested. */
export interface FreezerIdea extends FreezerInput {
  ingredients: IngredientInput[]
}

export function freezerPrompt(text: string, data: MenuData): string {
  const have = liveFreezer(data).map((i) => i.name)
  return [
    'Suggest snacks and desserts a household can make at home in one batch and freeze in portions, so some are always ready. Only suggest things that freeze well. Reply with only a JSON array, no other text.',
    'Give at most ' + MAX_IDEAS + ', in this shape: [{"name": a short name, "kind": "snack" or "dessert", "makes": how many portions one batch makes, "months": how many months it keeps its quality in the freezer, "ingredients": [' + INGREDIENT_SHAPE + ']}].',
    'List what needs buying for one batch, and leave out salt, pepper, oil and water.',
    shopLine(shopNames(data)),
    ...(have.length > 0 ? ['They already have these, so suggest different ones: ' + have.join(', ') + '.'] : []),
    ...prefsLines(currentPrefs(data)),
    'What they asked for:',
    text.trim(),
  ].join('\n')
}

const between = (value: unknown, least: number, most: number, otherwise: number): number =>
  typeof value === 'number' && Number.isInteger(value) && value >= least && value <= most ? value : otherwise

/** The new ideas in the reply, or null when there are none. */
export function parseFreezerReply(reply: string, data: MenuData): FreezerIdea[] | null {
  const taken = new Set(liveFreezer(data).map((i) => i.name.toLowerCase()))
  const ideas: FreezerIdea[] = []
  for (const { name, entry } of ideasIn(reply)) {
    if (ideas.length === MAX_IDEAS) break
    const ingredients = readIngredients(entry.ingredients, shopNames(data))
    if (taken.has(name.toLowerCase()) || ingredients.length === 0) continue
    taken.add(name.toLowerCase())
    const kind: FreezerKind = FREEZER_KINDS.find((k) => k === entry.kind) ?? 'snack'
    ideas.push({ name, kind, makes: between(entry.makes, 1, 200, NEW_ITEM.makes), low: NEW_ITEM.low, months: between(entry.months, 1, 24, NEW_ITEM.months), ingredients })
  }
  return ideas.length > 0 ? ideas : null
}

export function addFreezerIdea(data: MenuData, idea: FreezerIdea, now: Date, id: string, ingredientIds: string[]): MenuData {
  return idea.ingredients.reduce((next, input, i) => addFreezerIngredient(next, id, input, now, ingredientIds[i]), addFreezer(data, idea, now, id))
}

/** What the recipe prompt says besides the dish and its ingredients. */
export function freezingLine(item: FreezerItem): string {
  return `It is a ${item.kind} made in one batch of ${item.makes} portions to freeze. End with how to cool, pack and freeze the portions, and how to thaw or reheat one.`
}
