/** What of Trip planner can be ticked to share: each trip, with its bookings, to-dos and packing list, and the saved pages. */
import { live } from '../shared/records.ts'
import { canRead, type Sends, type Shareable } from '../shared/shareParts.ts'
import { exportJson, parseJson } from './transfer.ts'
import type { Booking, Todo, Trip, TripData } from './types.ts'
import type { SavedPage } from '../shared/savedPages.ts'

const PAGES = 'pages'

export const SHARE_TRIPS: Shareable<TripData> = {
  items: (data) => live(data.trips).map((t) => ({ key: t.id, label: t.name })),
  extras: [{ key: PAGES, label: 'Saved pages' }],
  keysOf: (collection, record) => [collection === 'pages' ? PAGES : collection === 'trips' ? record.id : (record as Booking | Todo).tripId],
  sends: {
    trips: { name: true, start: true, end: true, budget: true } satisfies Sends<Trip>,
    bookings: { tripId: true, type: true, title: true, date: true, endDate: true, time: true, place: true, ref: true, notes: true, booked: true, cost: true } satisfies Sends<Booking>,
    todos: { tripId: true, title: true, done: true, packing: true } satisfies Sends<Todo>,
    pages: { name: true, html: true, savedOn: true } satisfies Sends<SavedPage>,
  },
  words: {
    trips: { one: 'trip', fields: { name: 'Name', start: 'First day', end: 'Last day', budget: 'Budget' } },
    bookings: { one: 'booking', fields: { title: 'Name', type: 'Kind', date: 'Date', endDate: 'Check-out', time: 'Time', place: 'Place', ref: 'Reference', notes: 'Notes', booked: 'Booked', cost: 'Cost' } },
    todos: { one: 'to-do', fields: { title: 'To-do', done: 'Done', packing: 'On the packing list' } },
    pages: { one: 'saved page', fields: { name: 'Name' } },
  },
  readable: canRead(parseJson, exportJson),
  toRecords: (d) => ({ trips: d.trips, bookings: d.bookings, todos: d.todos, pages: d.pages ?? [] }),
  withRecords: (d, r) => ({
    ...d, trips: r.trips as Trip[], bookings: r.bookings as Booking[], todos: r.todos as Todo[],
    ...(d.pages === undefined && r.pages.length === 0 ? {} : { pages: r.pages as SavedPage[] }),
  }),
}
