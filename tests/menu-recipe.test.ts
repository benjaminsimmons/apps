import { describe, expect, it } from 'vitest'
import { RECIPE_MAX, RECIPE_NOTHING, missingIngredients, parseRecipeReply, recipePrompt } from '../src/menu/recipe.ts'
import type { IngredientInput } from '../src/menu/ingredients.ts'
import { NO_PREFS } from '../src/menu/prefs.ts'
import { ing, sampleMeal } from './menu-fixtures.ts'

const pizza = sampleMeal('pizza', 'Homemade pizza', [ing('p1', 'Pizza bases', '2', 'Coles', 'bakery'), ing('p2', 'Basil', '', '', 'veg')])
const reply = (v: unknown) => '```json\n' + JSON.stringify(v) + '\n```'

describe('recipe', () => {
  it('prompt', () => {
    const lines = recipePrompt(pizza, NO_PREFS).split('\n')
    expect(lines).toEqual([
      'Write a recipe for a household to cook at home. Reply with only JSON, with no markdown, laid out like this:',
      '{"ingredients": [{"name": "Chicken thighs", "amount": "500 g", "aisle": "meat"}], "method": ["1. Heat the oven to 200 degrees, 10 minutes."]}',
      'Each aisle is one of: veg, bakery, meat, fish, dairy, pantry, frozen, other.',
      'The meal: Homemade pizza',
      'Its ingredients: Pizza bases (2), Basil.',
      'List every ingredient the recipe uses, with its amount. Write the method as numbered steps, one per list entry, with timings.',
      'Recipes should be everyday home cooking.',
    ])
  })
  it('prompt: serves, minutes, no ingredients and preferences', () => {
    const meal = sampleMeal('soup', 'Leek soup', [], { serves: 4, minutes: 30 })
    const lines = recipePrompt(meal, { avoid: ['onion'], allergies: [], level: 'simple' }).split('\n')
    expect(lines[4]).toBe('No ingredients are listed yet, so choose them.')
    expect(lines[5]).toBe('It serves 4.')
    expect(lines[6]).toBe('It should take about 30 minutes.')
    expect(lines.slice(8)).toEqual(['They do not eat: onion. Leave these out.', 'Keep recipes simple: few ingredients and few steps.'])
    expect(recipePrompt(meal, { avoid: [], allergies: [], level: 'simple', likes: 'one protein and 3 veg' }).split('\n'))
      .toContain('Their preferences, in their own words: "one protein and 3 veg". Follow these where you can, but never against the allergies or the foods they do not eat.')
  })
  it('parse', () => {
    expect(parseRecipeReply(reply({
      ingredients: [{ name: ' Pizza bases ', amount: ' 2 ', aisle: 'bakery' }, { name: 'Salt', aisle: 'spices' }, { name: '  ' }, 'Basil', { amount: '1' }],
      method: ['1. Heat the oven.', '2. Bake.'],
    }))).toEqual({
      method: '1. Heat the oven.\n2. Bake.',
      ingredients: [{ name: 'Pizza bases', amount: '2', shop: '', aisle: 'bakery' }, { name: 'Salt', amount: '', shop: '', aisle: 'other' }],
    })
    expect(parseRecipeReply('{"method": "  Just bake it.  "}')).toEqual({ method: 'Just bake it.', ingredients: [] })
    expect(parseRecipeReply('{"method": "Bake.", "ingredients": "lots"}')).toEqual({ method: 'Bake.', ingredients: [] })
    expect(parseRecipeReply('2 pizza bases\n1. Heat the oven.')).toBeNull()
    expect(parseRecipeReply('[]')).toBeNull()
    expect(parseRecipeReply('{"method": ["1. Heat", 2]}')).toBeNull()
    expect(parseRecipeReply('{"method": "   "}')).toBeNull()
    expect(parseRecipeReply('{"ingredients": []}')).toBeNull()
    expect(parseRecipeReply(JSON.stringify({ method: 'x'.repeat(RECIPE_MAX + 1) }))).toBeNull()
    expect(parseRecipeReply(JSON.stringify({ method: 'x'.repeat(RECIPE_MAX) }))?.method).toHaveLength(RECIPE_MAX)
    expect(RECIPE_NOTHING).toBe('Gemini did not write a recipe. Try again.')
  })
  it('missing', () => {
    const found: IngredientInput[] = [
      { name: 'basil', amount: '', shop: '', aisle: 'veg' },
      { name: 'Mozzarella', amount: '200 g', shop: '', aisle: 'dairy' },
      { name: 'Tomato paste', amount: '1 tin', shop: '', aisle: 'pantry' },
      { name: ' mozzarella ', amount: '', shop: '', aisle: 'dairy' },
    ]
    expect(missingIngredients(pizza, found).map((i: IngredientInput) => i.name)).toEqual(['Mozzarella', 'Tomato paste'])
    expect(missingIngredients(pizza, [])).toEqual([])
  })
})
