import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { NO_MEAL, addIngredient, deleteMeal, setRecipe } from '../src/menu/meals.ts'
import { NUTRITION_RANGE, isNutrition, nutritionPrompt, parseNutritionReply, setNutrition } from '../src/menu/nutrition.ts'
import { setPeople } from '../src/menu/people.ts'
import { copyForSeason } from '../src/menu/season.ts'
import { SHARE_MEALS } from '../src/menu/shareMeals.ts'
import { BAD_BACKUP, exportJson, parseJson } from '../src/menu/transfer.ts'
import type { MenuData } from '../src/menu/types.ts'
import { NOW, ing, sampleData, sampleMeal } from './menu-fixtures.ts'
import { checkSchema } from './schema-check.ts'

const FULL = { calories: 520, protein: 31, carbs: 60, fibre: 8 }
const pizza = (data: MenuData) => data.meals.find((m) => m.id === 'pizza')
const saved = () => setNutrition(sampleData(), 'pizza', FULL, NOW)
const schema = JSON.parse(readFileSync('public/schemas/menu.schema.json', 'utf8')) as Record<string, unknown>

describe('setNutrition', () => {
  it('saves the numbers on that meal only, and marks it changed', () => {
    const before = sampleData()
    const after = setNutrition(before, 'pizza', FULL, NOW)
    expect(pizza(after)?.nutrition).toEqual(FULL)
    expect(pizza(after)?.updatedAt).toBe(NOW.toISOString())
    expect(after.meals.filter((m) => m.id !== 'pizza')).toEqual(before.meals.filter((m) => m.id !== 'pizza'))
    expect(after.weeks).toEqual(before.weeks)
    expect(before).toEqual(sampleData())
  })

  it('keeps 0, leaves out what is not given, and rounds to one decimal place', () => {
    expect(pizza(setNutrition(sampleData(), 'pizza', { protein: 12.34, fibre: 0 }, NOW))?.nutrition).toEqual({ protein: 12.3, fibre: 0 })
  })

  it('always saves in the same order, so sharing sees no change where there is none', () => {
    const mixed = setNutrition(sampleData(), 'pizza', { fibre: 8, carbs: 60, protein: 31, calories: 520 }, NOW)
    expect(JSON.stringify(pizza(mixed)?.nutrition)).toBe(JSON.stringify(FULL))
  })

  it('replaces what was saved, and removes the field when nothing is given', () => {
    expect(pizza(setNutrition(saved(), 'pizza', { calories: 400 }, NOW))?.nutrition).toEqual({ calories: 400 })
    expect(pizza(setNutrition(saved(), 'pizza', {}, NOW))).not.toHaveProperty('nutrition')
  })

  it('refuses numbers out of range, and takes both ends of it', () => {
    for (const bad of [-1, 10000, NaN, Infinity]) expect(() => setNutrition(sampleData(), 'pizza', { carbs: bad }, NOW)).toThrow(NUTRITION_RANGE)
    expect(pizza(setNutrition(sampleData(), 'pizza', { calories: 9999, carbs: 0 }, NOW))?.nutrition).toEqual({ calories: 9999, carbs: 0 })
  })

  it('refuses a missing or deleted meal', () => {
    expect(() => setNutrition(sampleData(), 'gone', FULL, NOW)).toThrow(NO_MEAL)
    expect(() => setNutrition(deleteMeal(sampleData(), 'pizza', NOW), 'pizza', FULL, NOW)).toThrow(NO_MEAL)
  })

  it('stays when the ingredients, recipe or people change', () => {
    let data = addIngredient(saved(), 'pizza', { name: 'Ham', amount: '100 g', shop: '', aisle: 'meat' }, NOW, 'ham')
    data = setRecipe(data, 'pizza', 'Bake it.', NOW)
    data = setPeople(data, 'pizza', { serves: 2, cookFor: 4 }, NOW)
    expect(pizza(data)?.nutrition).toEqual(FULL)
  })
})

describe('nutrition in files, sharing and season versions', () => {
  it('comes back from an export, which fits the schema', () => {
    const text = exportJson(saved())
    expect(pizza(parseJson(text))?.nutrition).toEqual(FULL)
    expect(checkSchema(schema, JSON.parse(text))).toEqual([])
  })

  it('opens a file from before nutrition existed', () => {
    expect(parseJson(exportJson(sampleData()))).toEqual(sampleData())
  })

  it('refuses a file with bad nutrition', () => {
    for (const nutrition of ['high', null, [], { protein: -1 }, { protein: '20' }, { protein: 10000 }]) {
      const file = { ...sampleData(), meals: [{ ...sampleMeal('m', 'Soup', []), nutrition }] }
      expect(isNutrition(nutrition)).toBe(false)
      expect(() => parseJson(JSON.stringify(file))).toThrow(BAD_BACKUP)
      expect(checkSchema(schema, file)).not.toEqual([])
    }
    expect(isNutrition({ calories: 0 })).toBe(true)
  })

  it('is shared, under a name people can read', () => {
    expect(SHARE_MEALS.sends.meals.nutrition).toBe(true)
    expect(SHARE_MEALS.words.meals.fields.nutrition).toBe('Nutrition')
  })

  it('goes with a version made for a season, and is not added to one without it', () => {
    const copy = (data: MenuData) => copyForSeason(data, 'pizza', 'summer', NOW, 'copy', ['x1', 'x2']).meals.find((m) => m.id === 'copy')
    expect(copy(saved())?.nutrition).toEqual(FULL)
    expect(copy(sampleData())).not.toHaveProperty('nutrition')
  })
})

describe('asking Gemini', () => {
  it('sends the name, the amounts as typed, the recipe and how many it serves', () => {
    const meal = sampleMeal('c', 'Curry', [ing('a', 'Chicken', '500 g', 'ALDI', 'meat')], { serves: 4, cookFor: 6, recipe: 'Simmer gently.' })
    const prompt = nutritionPrompt(meal)
    for (const part of ['Curry', 'Chicken', '500 g', 'Simmer gently.', 'calories', 'protein', 'carbs', 'fibre']) expect(prompt).toContain(part)
    expect(prompt).toMatch(/serves 4\b/i)
    expect(prompt).not.toContain('750 g')
  })

  it('asks Gemini to judge the servings only when they are not given', () => {
    expect(nutritionPrompt(sampleMeal('c', 'Curry', []))).toContain('judge how many servings')
    expect(nutritionPrompt(sampleMeal('c', 'Curry', [], { serves: 4 }))).not.toContain('judge how many servings')
  })

  it('works for a meal with only a name', () => {
    const prompt = nutritionPrompt(sampleMeal('c', 'Leek soup', []))
    expect(prompt).toContain('Leek soup')
    expect(prompt).not.toContain('undefined')
  })

  it('reads a plain or fenced reply', () => {
    expect(parseNutritionReply(JSON.stringify(FULL))).toEqual(FULL)
    expect(parseNutritionReply('```json\n' + JSON.stringify(FULL) + '\n```')).toEqual(FULL)
  })

  it('drops what it cannot use, and rounds the rest', () => {
    expect(parseNutritionReply('{"calories": 520, "protein": 31.26, "carbs": "lots", "fibre": -2, "fat": 9}')).toEqual({ calories: 520, protein: 31.3 })
  })

  it('gives null when there is nothing to use', () => {
    for (const reply of ['', 'Sorry, I cannot say.', '[]', 'null', '{}', '{"calories": null}', '{"calories": 10000}']) expect(parseNutritionReply(reply)).toBeNull()
  })
})
