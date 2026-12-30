import type { TripData } from './types.ts'
import { BOOKING_TYPES, TripError } from './types.ts'
import { mergeRecords } from '../shared/records.ts'
import type { SavedPage } from '../shared/savedPages.ts'
import { isSavedPage } from '../shared/savedPages.ts'

export const BAD_BACKUP = 'This file is not a Trip planner backup.'

export function exportJson(data: TripData): string {
  return JSON.stringify(data, null, 2)
}

export function parseJson(text: string): TripData {
  let obj: unknown
  try {
    obj = JSON.parse(text)
  } catch {
    throw new TripError(BAD_BACKUP)
  }

  if (typeof obj !== 'object' || obj === null) {
    throw new TripError(BAD_BACKUP)
  }

  const o = obj as Record<string, unknown>
  if (o.version !== 1) {
    throw new TripError(BAD_BACKUP)
  }

  if (!Array.isArray(o.trips)) {
    throw new TripError(BAD_BACKUP)
  }

  if (!Array.isArray(o.bookings)) {
    throw new TripError(BAD_BACKUP)
  }

  if (!Array.isArray(o.todos)) {
    throw new TripError(BAD_BACKUP)
  }

  // Validate trips
  for (const trip of o.trips) {
    if (typeof trip !== 'object' || trip === null) {
      throw new TripError(BAD_BACKUP)
    }
    const t = trip as Record<string, unknown>
    if (typeof t.id !== 'string') {
      throw new TripError(BAD_BACKUP)
    }
    if (typeof t.name !== 'string') {
      throw new TripError(BAD_BACKUP)
    }
    if (typeof t.start !== 'string') {
      throw new TripError(BAD_BACKUP)
    }
    if (t.budget !== undefined && (typeof t.budget !== 'number' || t.budget < 0)) {
      throw new TripError(BAD_BACKUP)
    }
    if (typeof t.end !== 'string') {
      throw new TripError(BAD_BACKUP)
    }
    if (typeof t.updatedAt !== 'string') {
      throw new TripError(BAD_BACKUP)
    }
    if ('deleted' in t && typeof t.deleted !== 'boolean') {
      throw new TripError(BAD_BACKUP)
    }
  }

  // Validate bookings
  for (const booking of o.bookings) {
    if (typeof booking !== 'object' || booking === null) {
      throw new TripError(BAD_BACKUP)
    }
    const b = booking as Record<string, unknown>
    if (typeof b.id !== 'string') {
      throw new TripError(BAD_BACKUP)
    }
    if (typeof b.tripId !== 'string') {
      throw new TripError(BAD_BACKUP)
    }
    if (!BOOKING_TYPES.some((t) => t === b.type)) {
      throw new TripError(BAD_BACKUP)
    }
    if (typeof b.title !== 'string') {
      throw new TripError(BAD_BACKUP)
    }
    if (typeof b.date !== 'string') {
      throw new TripError(BAD_BACKUP)
    }
    if (b.endDate !== undefined && typeof b.endDate !== 'string') {
      throw new TripError(BAD_BACKUP)
    }
    if (typeof b.time !== 'string') {
      throw new TripError(BAD_BACKUP)
    }
    if (typeof b.place !== 'string') {
      throw new TripError(BAD_BACKUP)
    }
    if (typeof b.ref !== 'string') {
      throw new TripError(BAD_BACKUP)
    }
    if (typeof b.notes !== 'string') {
      throw new TripError(BAD_BACKUP)
    }
    if (typeof b.booked !== 'boolean') {
      throw new TripError(BAD_BACKUP)
    }
    if (typeof b.updatedAt !== 'string') {
      throw new TripError(BAD_BACKUP)
    }
    if (b.cost !== undefined && (typeof b.cost !== 'number' || b.cost < 0)) {
      throw new TripError(BAD_BACKUP)
    }
    if ('deleted' in b && typeof b.deleted !== 'boolean') {
      throw new TripError(BAD_BACKUP)
    }
  }

  // Validate todos
  for (const todo of o.todos) {
    if (typeof todo !== 'object' || todo === null) {
      throw new TripError(BAD_BACKUP)
    }
    const t = todo as Record<string, unknown>
    if (typeof t.id !== 'string') {
      throw new TripError(BAD_BACKUP)
    }
    if (typeof t.tripId !== 'string') {
      throw new TripError(BAD_BACKUP)
    }
    if (typeof t.title !== 'string') {
      throw new TripError(BAD_BACKUP)
    }
    if (t.packing !== undefined && typeof t.packing !== 'boolean') {
      throw new TripError(BAD_BACKUP)
    }
    if (typeof t.done !== 'boolean') {
      throw new TripError(BAD_BACKUP)
    }
    if (typeof t.updatedAt !== 'string') {
      throw new TripError(BAD_BACKUP)
    }
    if ('deleted' in t && typeof t.deleted !== 'boolean') {
      throw new TripError(BAD_BACKUP)
    }
  }

  const data: TripData = {
    version: 1,
    trips: o.trips as TripData['trips'],
    bookings: o.bookings as TripData['bookings'],
    todos: o.todos as TripData['todos'],
  }

  if (o.pages !== undefined) {
    if (!Array.isArray(o.pages)) {
      throw new TripError(BAD_BACKUP)
    }
    for (const page of o.pages) {
      if (!isSavedPage(page)) {
        throw new TripError(BAD_BACKUP)
      }
    }
    data.pages = o.pages as SavedPage[]
  }

  return data
}

export function mergeData(mine: TripData, theirs: TripData): TripData {
  const result: TripData = {
    version: 1,
    trips: mergeRecords(mine.trips, theirs.trips),
    bookings: mergeRecords(mine.bookings, theirs.bookings),
    todos: mergeRecords(mine.todos, theirs.todos),
  }

  if (mine.pages !== undefined || theirs.pages !== undefined) {
    result.pages = mergeRecords(mine.pages ?? [], theirs.pages ?? [])
  }

  return result
}
