/** What of Trip planner can be ticked to share: each trip, with its bookings and to-dos, and the saved pages. */
import { live } from '../shared/records.ts'
import type { Shareable } from '../shared/shareParts.ts'
import type { Booking, Todo, Trip, TripData } from './types.ts'
import type { SavedPage } from '../shared/savedPages.ts'

const PAGES = 'pages'

export const SHARE_TRIPS: Shareable<TripData> = {
  items: (data) => live(data.trips).map((t) => ({ key: t.id, label: t.name })),
  extras: [{ key: PAGES, label: 'Saved pages' }],
  keysOf: (collection, record) => [collection === 'pages' ? PAGES : collection === 'trips' ? record.id : (record as Booking | Todo).tripId],
  toRecords: (d) => ({ trips: d.trips, bookings: d.bookings, todos: d.todos, pages: d.pages ?? [] }),
  withRecords: (d, r) => ({
    ...d, trips: r.trips as Trip[], bookings: r.bookings as Booking[], todos: r.todos as Todo[],
    ...(d.pages === undefined && r.pages.length === 0 ? {} : { pages: r.pages as SavedPage[] }),
  }),
}
