# menu takeaways.ts

**File:** `src/menu/takeaways.ts`
**Tests:** `tests/menu-takeaways.test.ts`
**Depends on:** `src/menu/prefs.ts`, `src/shared/replyJson.ts`

## Purpose
What the Menu planner asks Gemini when someone wants somewhere to eat near where they are, how the reply becomes
a list of restaurants and takeaway shops, and the Google Maps links for one place or for a search
("Menu planner: ask Gemini for takeaways nearby"). Pure: asking Gemini is the page's job.

## Interface
```ts
import type { PrefsInput } from './prefs.ts'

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

export const PLACES_MAX = 8
export const TAKEAWAY_NOTHING = 'Gemini did not name any places near there. Try a nearby suburb or town, or ask another way.'
export const MAPS_SEARCH = 'https://www.google.com/maps/search/?api=1&query='

export function takeawayPrompt(where: string, wanted: string, prefs: PrefsInput): string
/** The places in the reply, or null when there are none. */
export function parseTakeawayReply(reply: string): FoodPlace[] | null
/** Google Maps searching for this one place. */
export function mapsLink(place: FoodPlace, where: string): string
/** Google Maps searching for what they feel like near where they are; needs no Gemini. */
export function searchLink(where: string, wanted: string): string
```

## Rules
- **prompt**: `takeawayPrompt` gives the lines in the Shape joined with `'\n'`: what to reply with, the shape of each place (at most `PLACES_MAX`, nearest first), to name only places Gemini is confident are real and still open, then `Where they are (a place name, or a latitude and longitude): ` + the trimmed `where`, then the food preference lines, then `What they feel like:` and the trimmed `wanted`. When `wanted` is blank once trimmed, those two lines are replaced by `They have not said what they feel like, so give a mix.`
- **prompt-prefs**: the food preference lines are `prefsLines(prefs)` from `./prefs.ts` without its last line. That last line is always about how involved recipes are, which does not apply to a restaurant. When `prefs.allergies` is not empty, the next line is `For any allergies, prefer places known to cater for them, and say so in "note".`
- **parse**: `parseTakeawayReply` reads the reply with `arrayIn` from `../shared/replyJson.ts`; when that gives null, so does this.
- **places**: each entry that `isObject` accepts and whose `name` (`textOf(entry.name, 100)`) is not empty and not the name of an earlier place, ignoring case, becomes a place, up to `PLACES_MAX`. `kind` is the value when it is one of `PLACE_KINDS`, otherwise `'both'`. `food` is `textOf(entry.food, 60)`, `address` is `textOf(entry.address, 150)` and `note` is `textOf(entry.note, 200)`. Any other entry is skipped.
- **nothing**: when no place is left, `parseTakeawayReply` gives null.
- **maps-link**: `mapsLink(place, where)` is `MAPS_SEARCH` + `encodeURIComponent(place.name + ', ' + address)`, where `address` is the place's address, or the trimmed `where` when the address is empty. Example: Spice House at `1 Made Up St` gives `'https://www.google.com/maps/search/?api=1&query=Spice%20House%2C%201%20Made%20Up%20St'`.
- **search-link**: `searchLink(where, wanted)` is `MAPS_SEARCH` + `encodeURIComponent(food + ' near ' + where.trim())`, where `food` is the trimmed `wanted`, or `restaurants and takeaways` when that is empty. Example: `searchLink(' Newtown ', ' cheap Thai ')` ends `query=cheap%20Thai%20near%20Newtown`.

## Shape
The whole file:
```ts
import { prefsLines, type PrefsInput } from './prefs.ts'
import { arrayIn, isObject, textOf } from '../shared/replyJson.ts'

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

export const PLACES_MAX = 8
export const TAKEAWAY_NOTHING = 'Gemini did not name any places near there. Try a nearby suburb or town, or ask another way.'
export const MAPS_SEARCH = 'https://www.google.com/maps/search/?api=1&query='

export function takeawayPrompt(where: string, wanted: string, prefs: PrefsInput): string {
  const want = wanted.trim()
  return [
    'Suggest restaurants and takeaway shops near a place, for a household deciding where to eat. Reply with only a JSON array, no other text.',
    'Give at most ' + PLACES_MAX + ' places, nearest first, in this shape: [{"name": the place\'s name, "kind": "restaurant", "takeaway" or "both", "food": the kind of food in a few words, such as "Thai" or "wood-fired pizza", "address": its street address, "note": one short line on why it suits them}].',
    'Name only places you are confident are real and still open for business near there. Leave out any you are unsure of: an empty array [] is better than a guess.',
    'Where they are (a place name, or a latitude and longitude): ' + where.trim(),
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
```

## Out of scope
Asking Gemini (the page does that with `askGemini`), finding where the device is (`myLocation.ts`), the screen,
saving places (nothing is saved).

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { prefsLines, type PrefsInput } from './prefs.ts'
import { arrayIn, isObject, textOf } from '../shared/replyJson.ts'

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

export const PLACES_MAX = 8
export const TAKEAWAY_NOTHING = 'Gemini did not name any places near there. Try a nearby suburb or town, or ask another way.'
export const MAPS_SEARCH = 'https://www.google.com/maps/search/?api=1&query='

export function takeawayPrompt(where: string, wanted: string, prefs: PrefsInput): string {
  const want = wanted.trim()
  return [
    'Suggest restaurants and takeaway shops near a place, for a household deciding where to eat. Reply with only a JSON array, no other text.',
    'Give at most ' + PLACES_MAX + ' places, nearest first, in this shape: [{"name": the place\'s name, "kind": "restaurant", "takeaway" or "both", "food": the kind of food in a few words, such as "Thai" or "wood-fired pizza", "address": its street address, "note": one short line on why it suits them}].',
    'Name only places you are confident are real and still open for business near there. Leave out any you are unsure of: an empty array [] is better than a guess.',
    'Where they are (a place name, or a latitude and longitude): ' + where.trim(),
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
```
