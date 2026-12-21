import type { ListColour, PlannerData, PlannerList } from './types.ts'
import { live } from '../shared/records.ts'

/** The colours a list can have, with their names, in the order List options offers them. */
export const LIST_COLOURS: [ListColour, string][] = [
  ['blue', 'Blue'], ['green', 'Green'], ['amber', 'Amber'], ['red', 'Red'], ['purple', 'Purple'], ['teal', 'Teal'], ['pink', 'Pink'],
]

/** The list's colour, or null when it has none or one this version does not know. */
export function listColour(list: PlannerList): ListColour | null {
  return LIST_COLOURS.some(([c]) => c === list.colour) ? (list.colour as ListColour) : null
}

/** Gives a live list a colour, or takes it off with null; a missing or deleted list returns the same data. */
export function setListColour(data: PlannerData, listId: string, colour: ListColour | null, now: Date): PlannerData {
  if (!live(data.lists).some((l) => l.id === listId)) return data
  const change = (l: PlannerList): PlannerList => {
    const changed: PlannerList = { ...l, colour, updatedAt: now.toISOString() }
    if (colour === null) delete changed.colour
    return changed
  }
  return { ...data, lists: data.lists.map((l) => (l.id === listId ? change(l) : l)) }
}
