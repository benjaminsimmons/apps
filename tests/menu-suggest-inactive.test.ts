import { describe, expect, it } from 'vitest'
import type { MenuData } from '../src/menu/types.ts'
import { parseSuggestReply, suggestPrompt } from '../src/menu/suggest.ts'
import { sampleData } from './menu-fixtures.ts'

const resting = (ids: string[]): MenuData => {
  const data = sampleData()
  return { ...data, meals: data.meals.map((m) => (ids.includes(m.id) ? { ...m, inactive: true } : m)) }
}

describe('suggest: inactive meals', () => {
  it('prompt-inactive', () => {
    const lines = suggestPrompt('soup', 'summer', resting(['fish', 'pizza'])).split('\n')
    expect(lines[4]).toBe('They already have these meals, so suggest different ones: Chicken salad, Chicken stir-fry, Spaghetti bolognese.')
    expect(lines[5]).toBe('They no longer make these, so do not suggest them either: Fish and chips, Homemade pizza.')
    expect(lines.slice(6)).toEqual(['Recipes should be everyday home cooking.', 'It is summer in Australia. Unless they ask for something else, suggest meals that suit the season and use what is in season then.', 'What they asked for:', 'soup'])
    const all = suggestPrompt('soup', 'summer', resting(['spag', 'stirfry', 'salad', 'fish', 'pizza'])).split('\n')
    expect(all[4]).toBe('They no longer make these, so do not suggest them either: Chicken salad, Chicken stir-fry, Fish and chips, Homemade pizza, Spaghetti bolognese.')
    expect(all.some((l) => l.startsWith('They already have these meals'))).toBe(false)
    expect(all).not.toContain('They have no meals saved yet.')
  })
  it('meals: an inactive meal is never suggested again', () => {
    const reply = JSON.stringify([
      { name: 'fish and chips', ingredients: [{ name: 'Fish', amount: '', shop: '', aisle: 'fish' }] },
      { name: 'Leek soup', ingredients: [{ name: 'Leeks', amount: '3', shop: '', aisle: 'veg' }] },
    ])
    expect(parseSuggestReply(reply, resting(['fish']))?.map((m) => m.name)).toEqual(['Leek soup'])
  })
})
