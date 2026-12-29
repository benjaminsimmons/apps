import { prefsLines, type PrefsInput } from './prefs.ts'
import { isPosition } from './myLocation.ts'
import { arrayIn, isObject, textOf } from '../shared/replyJson.ts'
import type { GeminiGrounding } from '../shared/geminiSources.ts'

/** Whether a place is for eating in, takeaway, or both. */
export type PlaceKind = 'restaurant' | 'takeaway' | 'both'

export const PLACE_KINDS: PlaceKind[] = ['restaurant', 'takeaway', 'both']

export const PLACE_KIND_LABELS: Record<PlaceKind, string> = {
  restaurant: 'Restaurant', takeaway: 'Takeaway', both: 'Restaurant and takeaway',
}

/** One place Gemini suggested. Text fields are `''` when Gemini gave none. */
export interface FoodPlace {
  name: string
  kind: PlaceKind
  /** The kind of food, such as `Thai`. */
  food: string
  address: string
  /** One line on why it suits them. */
  note: string
}

/** What one search found: the places, and the Google sources and searches Gemini used to find them. */
export interface TakeawayFind extends GeminiGrounding {
  places: FoodPlace[]
}

export const PLACES_MAX = 8
export const TAKEAWAY_NOTHING = 'Gemini found no places near there on Google. Try a nearby suburb or town, or use Search on Google Maps below.'
export const TAKEAWAY_TRY_MAPS = 'Use Search on Google Maps below instead: it needs no key.'
export const MAPS_SEARCH = 'https://www.google.com/maps/search/?api=1&query='

export function takeawayPrompt(where: string, wanted: string, prefs: PrefsInput): string {
  const want = wanted.trim()
  return [
    'Search Google for restaurants and takeaway shops near a place, for a household deciding where to eat. Reply with only a JSON array, no other text.',
    'Give at most ' + PLACES_MAX + ' places, nearest first, in this shape: [{"name": the place\'s name, "kind": "restaurant", "takeaway" or "both", "food": the kind of food in a few words, such as "Thai" or "wood-fired pizza", "address": its street address, "note": one short line on why it suits them}].',
    'Name only places your search found near there that are open for business. Leave out any you did not find: an empty array [] is better than a guess.',
    'Where they are (a place name, or a latitude and longitude): ' + where.trim(),
    ...(isPosition(where) ? ['That is where their phone is. Work out the suburb or town at those coordinates, and search for places near it.'] : []),
    ...prefsLines(prefs).slice(0, -1),
    ...(prefs.allergies.length > 0 ? ['For any allergies, prefer places known to cater for them, and say so in "note".'] : []),
    ...(want === '' ? ['They have not said what they feel like, so give a mix.'] : ['What they feel like:', want]),
  ].join('\n')
}

/** The places in the reply, or null when there are none. */
export function parseTakeawayReply(reply: string): FoodPlace[] | null {
  const entries = arrayIn(reply)
  if (entries === null) return null
  const seen = new Set<string>()
  const places: FoodPlace[] = []
  for (const entry of entries) {
    if (places.length === PLACES_MAX) break
    if (!isObject(entry)) continue
    const name = textOf(entry.name, 100)
    if (name === '' || seen.has(name.toLowerCase())) continue
    seen.add(name.toLowerCase())
    const kind = PLACE_KINDS.find((k) => k === entry.kind) ?? 'both'
    places.push({ name, kind, food: textOf(entry.food, 60), address: textOf(entry.address, 150), note: textOf(entry.note, 200) })
  }
  return places.length > 0 ? places : null
}

/** Google Maps searching for this one place. */
export function mapsLink(place: FoodPlace, where: string): string {
  const address = place.address !== '' ? place.address : where.trim()
  return MAPS_SEARCH + encodeURIComponent(place.name + ', ' + address)
}

/** Google Maps searching for what they feel like near where they are; needs no Gemini. */
export function searchLink(where: string, wanted: string): string {
  const food = wanted.trim() !== '' ? wanted.trim() : 'restaurants and takeaways'
  return MAPS_SEARCH + encodeURIComponent(food + ' near ' + where.trim())
}
