import { describe, expect, it } from 'vitest'
import { RECIPE_MAX, RECIPE_NOTHING, parseRecipeReply, recipePrompt } from '../src/menu/recipe.ts'
import { NO_PREFS } from '../src/menu/prefs.ts'
import { ing, sampleMeal } from './menu-fixtures.ts'

const pizza = sampleMeal('pizza', 'Homemade pizza', [ing('p1', 'Pizza bases', '2', 'Coles', 'bakery'), ing('p2', 'Basil', '', '', 'veg')])

describe('recipe', () => {
  it('prompt', () => {
    const lines = recipePrompt(pizza, NO_PREFS).split('\n')
    expect(lines).toEqual([
      'Write a recipe for a household to cook at home. Reply with only the recipe as plain text, with no title and no markdown.',
      'The meal: Homemade pizza',
      'Its ingredients: Pizza bases (2), Basil.',
      'List the ingredients with their amounts first, one per line, then the method as numbered steps, one per line, with timings.',
      'Recipes should be everyday home cooking.',
    ])
  })
  it('prompt: serves, minutes, no ingredients and preferences', () => {
    const meal = sampleMeal('soup', 'Leek soup', [], { serves: 4, minutes: 30 })
    const lines = recipePrompt(meal, { avoid: ['onion'], allergies: [], level: 'simple' }).split('\n')
    expect(lines[2]).toBe('No ingredients are listed yet, so choose them.')
    expect(lines[3]).toBe('It serves 4.')
    expect(lines[4]).toBe('It should take about 30 minutes.')
    expect(lines.slice(6)).toEqual(['They do not eat: onion. Leave these out.', 'Keep recipes simple: few ingredients and few steps.'])
  })
  it('parse', () => {
    expect(parseRecipeReply('```text\n2 pizza bases\n\n1. Heat the oven.\n```')).toBe('2 pizza bases\n\n1. Heat the oven.')
    expect(parseRecipeReply('  Just bake it.  ')).toBe('Just bake it.')
    expect(parseRecipeReply('```\n\n```')).toBeNull()
    expect(parseRecipeReply('   ')).toBeNull()
    expect(parseRecipeReply('x'.repeat(RECIPE_MAX + 1))).toBeNull()
    expect(parseRecipeReply('x'.repeat(RECIPE_MAX))).toHaveLength(RECIPE_MAX)
    expect(RECIPE_NOTHING).toBe('Gemini did not write a recipe. Try again.')
  })
})
