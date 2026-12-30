import { live } from '../shared/records.ts'
import { NO_TRIP } from './trips.ts'
import { TripError, type Todo, type Trip, type TripData } from './types.ts'

export const PACKING_BLANK = 'Write what to pack.'

/** A trip's things to pack: the unpacked ones first, each part in the order added. */
export function packingList(data: TripData, tripId: string): Todo[] {
  const items = live(data.todos).filter((t) => t.tripId === tripId && t.packing === true)
  return [...items.filter((t) => !t.done), ...items.filter((t) => t.done)]
}

function withItems(data: TripData, tripId: string, titles: string[], now: Date, makeId: () => string): TripData {
  if (!live(data.trips).some((t) => t.id === tripId)) throw new TripError(NO_TRIP)
  const added = titles.map((title): Todo => ({ id: makeId(), tripId, title, done: false, packing: true, updatedAt: now.toISOString() }))
  return { ...data, todos: [...data.todos, ...added] }
}

export function addPacking(data: TripData, tripId: string, title: string, now: Date, makeId: () => string): TripData {
  if (title.trim() === '') throw new TripError(PACKING_BLANK)
  return withItems(data, tripId, [title.trim()], now, makeId)
}

export interface PackingSource {
  trip: Trip
  /** How many of its things this trip does not have yet. */
  count: number
}

const same = (title: string) => title.trim().toLowerCase()

/** The things on another trip's list that this trip's list does not have, each once, in the order added. */
function missing(data: TripData, tripId: string, fromId: string): string[] {
  const seen = new Set(packingList(data, tripId).map((t) => same(t.title)))
  return live(data.todos).filter((t) => t.tripId === fromId && t.packing === true).flatMap((t) => {
    if (seen.has(same(t.title))) return []
    seen.add(same(t.title))
    return [t.title]
  })
}

/** The other trips with something to copy, the latest first. */
export function packingSources(data: TripData, tripId: string): PackingSource[] {
  return live(data.trips).filter((t) => t.id !== tripId)
    .map((trip) => ({ trip, count: missing(data, tripId, trip.id).length }))
    .filter((s) => s.count > 0)
    .sort((a, b) => (a.trip.start < b.trip.start ? 1 : -1))
}

/** Adds another trip's things to this trip's list, all still to pack. What it already has is left alone. */
export function copyPacking(data: TripData, tripId: string, fromId: string, now: Date, makeId: () => string): TripData {
  return withItems(data, tripId, missing(data, tripId, fromId), now, makeId)
}
