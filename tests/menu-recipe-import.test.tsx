// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { likelyAisle } from '../src/menu/aisleWords.ts'
import { readIngredient } from '../src/menu/ingredientLine.ts'
import { RecipeImport } from '../src/menu/RecipeImport.tsx'
import { readRecipe } from '../src/menu/recipeText.ts'
import { addSuggestedMeal, whyNotAdded, type SuggestedMeal } from '../src/menu/suggest.ts'
import { emptyMenu } from '../src/menu/types.ts'
import { knownIngredient } from '../src/menu/views.ts'
import { NOW } from './menu-fixtures.ts'

afterEach(cleanup)

// Made up, laid out as a copied page is.
const PAGE = `Skip to content
Jump to Recipe
Smoky bean chilli
Prep Time: 10 mins
Total time: 1 hour 15 mins
Serves 4
1x 2x 3x
Ingredients
Deselect all
For the chilli:
▢ 2 x 400g tins kidney beans, drained
▢ 1 ½ tbsp olive oil
• 2 onions, finely chopped
500 g / 1 lb beef mince
1 (400g) can chopped tomatoes
Salt and pepper to taste
To serve
200 ml sour cream
Method
1. Fry the onions for 10 minutes.
2. Add 500 g of mince and the rest.

Notes
Freezes well.
Comments
Lovely!`

describe('a line of a recipe', () => {
  it('is an amount and a name, without how to prepare it', () => {
    const cases: [string, string, string][] = [
      ['500g beef mince, crumbled', '500 g', 'beef mince'], ['2 onions', '2', 'onions'], ['1 1/2 cups plain flour', '1 1/2 cups', 'plain flour'], ['½ tsp salt', '½ tsp', 'salt'],
      ['1½ cups of milk', '1½ cups', 'milk'], ['2-3 cloves garlic (crushed)', '2-3 cloves', 'garlic'], ['2 x 400g tins tomatoes', '2 x 400 g tins', 'tomatoes'], ['Pinch of nutmeg', '', 'Pinch of nutmeg'],
      ['2 large eggs', '2', 'large eggs'], ['500 g / 1 lb beef', '500 g', 'beef'], ['Parsley, to serve', '', 'Parsley'], ['1kg potatoes', '1 kg', 'potatoes'], ['', '', ''], ['1,000 g flour', '1000 g', 'flour'],
      ['2 boneless, skinless chicken breasts', '2', 'boneless, skinless chicken breasts'], ['1 kg peeled, deveined prawns', '1 kg', 'peeled, deveined prawns'], ['2 large onions, sliced', '2', 'large onions'],
    ]
    for (const [line, amount, name] of cases) expect(readIngredient(line), line).toEqual({ amount, name })
  })
  it('is put in the aisle its name suggests', () => {
    const cases = { 'chicken thighs': 'meat', 'chicken stock': 'pantry', 'coconut milk': 'pantry', milk: 'dairy', eggs: 'dairy', eggplant: 'veg', tomatoes: 'veg', 'tomato paste': 'pantry', 'frozen peas': 'frozen', 'black pepper': 'pantry', 'red pepper': 'veg', 'salmon fillets': 'fish', tortillas: 'bakery', 'green beans': 'veg', 'dish cloth': 'other' }
    for (const [name, aisle] of Object.entries(cases)) expect(likelyAisle(name), name).toBe(aisle)
  })
})

describe('a pasted recipe', () => {
  it('is sorted into its parts, without the rest of the page', () => {
    const r = readRecipe(PAGE)
    expect([r.name, r.serves, r.minutes]).toEqual(['Smoky bean chilli', 4, 75])
    expect(r.ingredients.map(readIngredient).map((i) => i.name)).toEqual(['kidney beans', 'olive oil', 'onions', 'beef mince', 'chopped tomatoes', 'Salt and pepper', 'sour cream'])
    expect(r.method).toBe('1. Fry the onions for 10 minutes.\n2. Add 500 g of mince and the rest.')
  })
  it('can have no headings', () => {
    const r = readRecipe('Quick pancakes\nServes 2\n1 cup flour\n2 eggs\nMix it all.\nFry in 3 batches.')
    expect(r).toEqual({ name: 'Quick pancakes', serves: 2, minutes: null, ingredients: ['1 cup flour', '2 eggs'], method: 'Mix it all.\nFry in 3 batches.' })
  })
  it('can have a heading only for the ingredients, or amounts on their own lines', () => {
    expect(readRecipe('Soup\nIngredients\n500 g\nleeks\n2\npotatoes\n1. Chop.\n2. Boil.')).toMatchObject({ ingredients: ['500 g leeks', '2 potatoes'], method: '1. Chop.\n2. Boil.' })
  })
  it('keeps every ingredient, whatever its unit or number looks like', () => {
    expect(readRecipe('Bread\nIngredients\nServes 4\n7 g yeast\n1,000 g flour\n10 cloves\n2 eggs\nMethod\nMix.').ingredients).toEqual(['7 g yeast', '1,000 g flour', '10 cloves', '2 eggs'])
    expect(readRecipe('Curry\nPreparation time: 10 mins\n400ml coconut milk\n3 medium onions\n1 mango\nMethod\nSimmer.')).toMatchObject({ name: 'Curry', ingredients: ['400ml coconut milk', '3 medium onions', '1 mango'], method: 'Simmer.' })
  })
  it('gives empty parts for text that is not a recipe', () => {
    expect(readRecipe('Hello there')).toEqual({ name: 'Hello there', serves: null, minutes: null, ingredients: [], method: '' })
    expect(readRecipe('')).toEqual({ name: '', serves: null, minutes: null, ingredients: [], method: '' })
  })
})

describe('bringing it in', () => {
  const paste = (text: string) => {
    fireEvent.change(screen.getByLabelText('The recipe'), { target: { value: text } })
    fireEvent.click(screen.getByRole('button', { name: 'Read the recipe' }))
  }
  it('adds the meal as checked, using the shop and aisle an ingredient already has', () => {
    const onAdd = vi.fn<(meal: SuggestedMeal) => boolean>(() => true)
    render(<RecipeImport known={(name) => (name === 'onions' ? { name, amount: '', shop: 'ALDI', aisle: 'veg' } : undefined)} problem={() => ''} onAdd={onAdd} />)
    paste(PAGE)
    fireEvent.change(screen.getByLabelText('Ingredients, one on each line'), { target: { value: '3 onions\n\n1 tin kidney beans' } })
    expect(screen.getAllByRole('listitem').map((l) => l.textContent)).toEqual(['onions (3) · Fruit and veg · ALDI', 'kidney beans (1 tin) · Pantry'])
    fireEvent.change(screen.getByLabelText('How many people it feeds'), { target: { value: '6' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add this meal' }))
    expect(onAdd).toHaveBeenCalledWith({
      name: 'Smoky bean chilli', serves: 6, minutes: 75, recipe: '1. Fry the onions for 10 minutes.\n2. Add 500 g of mince and the rest.',
      ingredients: [{ name: 'onions', amount: '3', shop: 'ALDI', aisle: 'veg' }, { name: 'kidney beans', amount: '1 tin', shop: '', aisle: 'pantry' }],
    })
    expect(screen.getByRole('status').textContent).toBe('Added Smoky bean chilli to your meals.')
    expect(screen.queryByLabelText('Meal name')).toBeNull()
  })
  it('keeps what was checked when the meal could not be added, and says when there is nothing to read', () => {
    render(<RecipeImport known={() => undefined} problem={(meal) => whyNotAdded(emptyMenu(), { ...meal, name: '' })} onAdd={() => true} />)
    fireEvent.click(screen.getByRole('button', { name: 'Read the recipe' }))
    expect(screen.getByRole('status').textContent).toBe('Paste the recipe first.')
    paste('Hello there')
    expect(screen.getByRole('status').textContent).toMatch(/^No ingredients were found/)
    fireEvent.click(screen.getByRole('button', { name: 'Add this meal' }))
    expect(screen.getByLabelText('Meal name')).toHaveProperty('value', 'Hello there')
    expect(screen.getByRole('alert').textContent).toBe('Give the meal a name.')
  })
  it('saves the method, how many it feeds and its minutes', () => {
    const onions = { name: 'Onions', amount: '3', shop: 'ALDI', aisle: 'veg' as const }
    const data = addSuggestedMeal(emptyMenu(), { name: 'Chilli', ingredients: [onions], recipe: 'Fry.', serves: 4, minutes: 75 }, NOW, 'm', ['i'])
    expect(data.meals[0]).toMatchObject({ name: 'Chilli', recipe: 'Fry.', serves: 4, minutes: 75, ingredients: [{ id: 'i', name: 'Onions' }] })
    expect(knownIngredient(data, 'onion')?.shop).toBe('ALDI')
    expect(addSuggestedMeal(emptyMenu(), { name: 'Chilli', ingredients: [] }, NOW, 'm', []).meals[0]).not.toHaveProperty('serves')
  })
})
