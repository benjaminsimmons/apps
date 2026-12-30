import { describe, expect, it } from 'vitest'
import { emptyMenu } from '../src/menu/types.ts'
import { MEAL_NAME_TAKEN } from '../src/menu/meals.ts'
import { addSuggestedMeal, parseSuggestReply, SUGGEST_MAX_INGREDIENTS, SUGGEST_MAX_MEALS, suggestPrompt, type SuggestedMeal } from '../src/menu/suggest.ts'
import { sampleData } from './menu-fixtures.ts'
import { setPrefs } from '../src/menu/prefs.ts'

const NOW = new Date('2027-01-04T09:00:00.000Z')
const reply = (meals: unknown): string => 'Here you go:\n```json\n' + JSON.stringify(meals) + '\n```'

describe('suggest', () => {
  it('prompt', () => {
    const lines = suggestPrompt('  quick dinners  ', 'summer', sampleData()).split('\n')
    expect(lines[0]).toBe('Suggest dinners for a household to cook at home. Reply with only a JSON array, no other text.')
    expect(lines[1]).toContain('Give at most 5 meals')
    expect(lines[1]).toContain('one of veg, bakery, meat, fish, dairy, pantry, frozen, other')
    expect(lines[2]).toBe('List what needs buying for the meal, and leave out salt, pepper, oil and water.')
    expect(lines[3]).toBe('For "shop", use one of these shops, or "" when any shop will do: ALDI, Coles.')
    expect(lines[4]).toBe('They already have these meals, so suggest different ones: Chicken salad, Chicken stir-fry, Fish and chips, Homemade pizza, Spaghetti bolognese.')
    expect(lines.slice(5)).toEqual(['Recipes should be everyday home cooking.', 'It is summer in Australia. Unless they ask for something else, suggest meals that suit the season and use what is in season then.', 'What they asked for:', 'quick dinners'])
    const empty = suggestPrompt('soup', 'summer', emptyMenu()).split('\n')
    expect(empty[3]).toBe('Leave "shop" as "".')
    expect(empty[4]).toBe('They have no meals saved yet.')
  })
  it('parse', () => {
    expect(parseSuggestReply('No ideas today.', sampleData())).toBeNull()
    expect(parseSuggestReply('[not json', sampleData())).toBeNull()
    expect(parseSuggestReply('[1, 2', sampleData())).toBeNull()
    expect(parseSuggestReply('{"name": "Soup", "ingredients": [{"name": "Leek"}]}', sampleData())).toBeNull()
    expect(parseSuggestReply('{"meals": [{"name": "Soup", "ingredients": []}]}', sampleData())).toBeNull()
  })
  it('meals', () => {
    const found = parseSuggestReply(reply([
      { name: '  Lamb curry  ', ingredients: [{ name: 'Lamb', amount: '500 g', shop: 'aldi', aisle: 'meat' }] },
      { name: 'spaghetti BOLOGNESE', ingredients: [{ name: 'Mince' }] },
      { name: 'lamb curry', ingredients: [{ name: 'Lamb' }] },
      { name: 'Empty one', ingredients: [] },
      { name: 'No list' },
      'just a string',
      { name: '', ingredients: [{ name: 'Rice' }] },
      { name: 'x'.repeat(150), ingredients: [{ name: 'Rice' }] },
    ]), sampleData())
    expect(found?.map((m) => m.name)).toEqual(['Lamb curry', 'x'.repeat(100)])
    const many = Array.from({ length: 8 }, (_, i) => ({ name: 'Meal ' + i, ingredients: [{ name: 'Rice' }] }))
    expect(parseSuggestReply(reply(many), sampleData())).toHaveLength(SUGGEST_MAX_MEALS)
  })
  it('ingredients', () => {
    const found = parseSuggestReply(reply([{ name: 'Lamb curry', ingredients: [
      { name: ' Lamb shoulder ', amount: ' 500 g ', shop: 'coles', aisle: 'meat' },
      { name: 'Curry paste', amount: 3, shop: 'Woolworths', aisle: 'spices' },
      { name: '  ' }, 'rice', null,
      { name: 'Yoghurt', amount: 'a'.repeat(60), aisle: 'dairy' },
    ] }]), sampleData())
    expect(found?.[0].ingredients).toEqual([
      { name: 'Lamb shoulder', amount: '500 g', shop: 'Coles', aisle: 'meat' },
      { name: 'Curry paste', amount: '', shop: '', aisle: 'other' },
      { name: 'Yoghurt', amount: 'a'.repeat(40), shop: '', aisle: 'dairy' },
    ])
    const lots = Array.from({ length: 30 }, (_, i) => ({ name: 'Item ' + i }))
    expect(parseSuggestReply(reply([{ name: 'Big stew', ingredients: lots }]), sampleData())?.[0].ingredients).toHaveLength(SUGGEST_MAX_INGREDIENTS)
  })
  it('nothing', () => {
    expect(parseSuggestReply(reply([]), sampleData())).toBeNull()
    expect(parseSuggestReply(reply([{ name: 'Chicken salad', ingredients: [{ name: 'Lettuce' }] }]), sampleData())).toBeNull()
  })
  it('add', () => {
    const meal: SuggestedMeal = { name: 'Lamb curry', ingredients: [
      { name: 'Lamb', amount: '500 g', shop: 'ALDI', aisle: 'meat' },
      { name: 'Rice', amount: '', shop: '', aisle: 'pantry' },
    ] }
    const next = addSuggestedMeal(sampleData(), meal, NOW, 'curry', ['i1', 'i2'])
    const added = next.meals.find((m) => m.id === 'curry')
    expect(added?.name).toBe('Lamb curry')
    expect(added?.ingredients).toEqual([
      { id: 'i1', name: 'Lamb', amount: '500 g', shop: 'ALDI', aisle: 'meat' },
      { id: 'i2', name: 'Rice', amount: '', shop: '', aisle: 'pantry' },
    ])
    expect(added?.updatedAt).toBe(NOW.toISOString())
    expect(() => addSuggestedMeal(sampleData(), { ...meal, name: 'Chicken salad' }, NOW, 'x', ['i1', 'i2'])).toThrow(MEAL_NAME_TAKEN)
  })
  it('prefs', () => {
    const data = setPrefs(sampleData(), { avoid: ['onion'], allergies: ['peanuts'], level: 'simple' }, NOW)
    const lines = suggestPrompt('soup', 'summer', data).split('\n')
    expect(lines.slice(5)).toEqual([
      'Allergies in the household: peanuts. Never include these, or anything made from them.',
      'They do not eat: onion. Leave these out.',
      'Keep recipes simple: few ingredients and few steps.',
      'It is summer in Australia. Unless they ask for something else, suggest meals that suit the season and use what is in season then.',
      'What they asked for:',
      'soup',
    ])
  })
  it('likes', () => {
    const data = setPrefs(sampleData(), { avoid: [], allergies: [], level: 'normal', likes: 'keto, salmon' }, NOW)
    expect(suggestPrompt('soup', 'summer', data).split('\n')).toContain('Their preferences, in their own words: "keto, salmon". Follow these where you can, but never against the allergies or the foods they do not eat.')
  })
})
