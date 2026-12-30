import { describe, expect, it } from 'vitest'
import { menuContext } from '../src/menu/aiContext.ts'
import { emptyMenu } from '../src/menu/types.ts'
import { sampleData } from './menu-fixtures.ts'

describe('menu aiContext', () => {
  it('parts: preferences, live meals and this week', () => {
    const data = sampleData()
    data.meals[1] = { ...data.meals[1], deleted: true }
    data.prefs = [{ id: 'household', updatedAt: '2027-01-01T00:00:00.000Z', avoid: ['onion'], allergies: [], level: 'simple' }]
    const parts = menuContext(data)
    expect(parts.map((p) => p.label)).toEqual(['Our food preferences', 'My meals', 'This week', 'My freezer snacks'])
    expect(JSON.parse(parts[0].text)).toEqual(data.prefs[0])
    expect((JSON.parse(parts[1].text) as { id: string }[]).map((m) => m.id)).toEqual(['spag', 'salad', 'fish', 'pizza'])
    expect(JSON.parse(parts[2].text)).toEqual(data.weeks[0])
  })
  it('likes: the preferences text follows the record', () => {
    const data = sampleData()
    data.prefs = [{ id: 'household', updatedAt: '2027-01-01T00:00:00.000Z', avoid: ['onion'], allergies: [], level: 'simple' }]
    data.likes = [{ id: 'household', updatedAt: '2027-01-01T00:00:00.000Z', text: 'keto' }]
    const [first, second] = menuContext(data)[0].text.split('\n')
    expect(JSON.parse(first)).toEqual(data.prefs[0])
    expect(second).toBe('Our preferences, in our own words: keto')
    data.prefs = undefined
    expect(menuContext(data)[0].text).toBe('Our preferences, in our own words: keto')
    data.likes = [{ id: 'household', updatedAt: '2027-01-01T00:00:00.000Z', text: '' }]
    expect(menuContext(data)[0].text).toBe('')
  })
  it('empty: nothing to share gives blank texts', () => {
    expect(menuContext(emptyMenu()).map((p) => p.text)).toEqual(['', '', '', ''])
  })
})
