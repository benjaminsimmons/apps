import { describe, expect, it } from 'vitest'
import { NO_PREFS, prefsLines, type PrefsInput } from '../src/menu/prefs.ts'
import {
  MAPS_SEARCH, PLACES_MAX, TAKEAWAY_NOTHING, TAKEAWAY_TRY_MAPS, mapsLink, parseTakeawayReply, searchLink, takeawayPrompt, type FoodPlace,
} from '../src/menu/takeaways.ts'

const HEAD = [
  'Search Google for restaurants and takeaway shops near a place, for a household deciding where to eat. Reply with only a JSON array, no other text.',
  'Give at most 8 places, nearest first, in this shape: [{"name": the place\'s name, "kind": "restaurant", "takeaway" or "both", "food": the kind of food in a few words, such as "Thai" or "wood-fired pizza", "address": its street address, "note": one short line on why it suits them}].',
  'Name only places your search found near there that are open for business. Leave out any you did not find: an empty array [] is better than a guess.',
  'Where they are (a place name, or a latitude and longitude): Newtown, Sydney',
]
const PHONE = 'That is where their phone is. Work out the suburb or town at those coordinates, and search for places near it.'
const MIX = 'They have not said what they feel like, so give a mix.'
const CATER = 'For any allergies, prefer places known to cater for them, and say so in "note".'
const place = (over: Partial<FoodPlace> = {}): FoodPlace => ({ name: 'Spice House', kind: 'takeaway', food: 'Thai', address: '1 Made Up St', note: '', ...over })

describe('takeaways', () => {
  it('prompt', () => {
    expect(takeawayPrompt(' Newtown, Sydney ', ' cheap Thai ', NO_PREFS)).toBe([...HEAD, 'What they feel like:', 'cheap Thai'].join('\n'))
    expect(takeawayPrompt('Newtown, Sydney', '   ', NO_PREFS)).toBe([...HEAD, MIX].join('\n'))
    expect(takeawayPrompt('Newtown, Sydney', '', NO_PREFS)).not.toContain(PHONE)
  })
  it('prompt-position', () => {
    const lines = takeawayPrompt(' -33.8688, 151.2093 ', '', NO_PREFS).split('\n')
    expect(lines.slice(3)).toEqual(['Where they are (a place name, or a latitude and longitude): -33.8688, 151.2093', PHONE, MIX])
  })
  it('messages', () => {
    expect(TAKEAWAY_NOTHING).toBe('Gemini found no places near there on Google. Try a nearby suburb or town, or use Search on Google Maps below.')
    expect(TAKEAWAY_TRY_MAPS).toBe('Use Search on Google Maps below instead: it needs no key.')
  })
  it('prompt-prefs', () => {
    const prefs: PrefsInput = { avoid: ['onion'], allergies: ['peanuts'], level: 'simple', likes: 'we like spicy food' }
    const lines = takeawayPrompt('Newtown, Sydney', '', prefs).split('\n')
    expect(lines).toEqual([...HEAD, ...prefsLines(prefs).slice(0, -1), CATER, MIX])
    expect(lines).toContain('Allergies in the household: peanuts. Never include these, or anything made from them.')
    expect(lines.join('\n')).not.toContain('Keep recipes simple')
    const noAllergy: PrefsInput = { avoid: ['onion'], allergies: [], level: 'normal' }
    const plain = takeawayPrompt('Newtown, Sydney', '', noAllergy).split('\n')
    expect(plain).toEqual([...HEAD, 'They do not eat: onion. Leave these out.', MIX])
  })
  it('parse', () => {
    expect(parseTakeawayReply('Sorry, I cannot help with that.')).toBeNull()
    expect(parseTakeawayReply('[{"name": "Spice House"')).toBeNull()
    expect(parseTakeawayReply('[not json]')).toBeNull()
  })
  it('places', () => {
    const reply = 'Here you go:\n[{"name": " Spice House ", "kind": "takeaway", "food": "Thai", "address": "1 Made Up St", "note": "Quick and cheap"},'
      + ' {"name": "spice house", "kind": "restaurant"}, {"name": "   "}, "text", 7, {"food": "Pizza"},'
      + ' {"name": "Pasta Place", "kind": "diner", "food": 42}]\nEnjoy'
    expect(parseTakeawayReply(reply)).toEqual([
      { name: 'Spice House', kind: 'takeaway', food: 'Thai', address: '1 Made Up St', note: 'Quick and cheap' },
      { name: 'Pasta Place', kind: 'both', food: '', address: '', note: '' },
    ])
    const long = JSON.stringify([{ name: 'n'.repeat(120), kind: 'restaurant', food: 'f'.repeat(80), address: 'a'.repeat(200), note: 'w'.repeat(300) }])
    const [cut] = parseTakeawayReply(long) ?? []
    expect([cut.name.length, cut.food.length, cut.address.length, cut.note.length]).toEqual([100, 60, 150, 200])
    expect(cut.kind).toBe('restaurant')
    const many = JSON.stringify(Array.from({ length: 10 }, (_, i) => ({ name: 'Place ' + i, kind: 'both' })))
    expect(parseTakeawayReply(many)?.map((p) => p.name)).toEqual(Array.from({ length: PLACES_MAX }, (_, i) => 'Place ' + i))
  })
  it('nothing', () => {
    expect(parseTakeawayReply('[]')).toBeNull()
    expect(parseTakeawayReply('[{"name": ""}, "x", 1]')).toBeNull()
  })
  it('maps-link', () => {
    expect(MAPS_SEARCH).toBe('https://www.google.com/maps/search/?api=1&query=')
    expect(mapsLink(place(), 'Newtown')).toBe('https://www.google.com/maps/search/?api=1&query=Spice%20House%2C%201%20Made%20Up%20St')
    expect(mapsLink(place({ address: '' }), ' Newtown ')).toBe('https://www.google.com/maps/search/?api=1&query=Spice%20House%2C%20Newtown')
  })
  it('search-link', () => {
    expect(searchLink(' Newtown ', ' cheap Thai ')).toBe('https://www.google.com/maps/search/?api=1&query=cheap%20Thai%20near%20Newtown')
    expect(searchLink('Newtown', '  ')).toBe('https://www.google.com/maps/search/?api=1&query=restaurants%20and%20takeaways%20near%20Newtown')
  })
})
