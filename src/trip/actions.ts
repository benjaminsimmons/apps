import type { BookingInput } from './bookings.ts'
import type { Change } from './useTrips.ts'
import type { TripData } from './types.ts'
import { parseJson, mergeData } from './transfer.ts'
import { importTrip as importTripFile } from './importFile.ts'
import { addTrip, updateTrip, deleteTrip, addTodo, toggleTodo, deleteTodo } from './trips.ts'
import { addBooking, updateBooking, deleteBooking } from './bookings.ts'

export interface TripActions {
  /** Gives the new trip's id, or null when a check failed. */
  addTrip(name: string, start: string, end: string): string | null
  updateTrip(id: string, name: string, start: string, end: string): boolean
  deleteTrip(id: string): boolean
  /** Gives the new booking's id, or null when a check failed. */
  addBooking(tripId: string, input: BookingInput): string | null
  updateBooking(id: string, input: BookingInput): boolean
  deleteBooking(id: string): boolean
  addTodo(tripId: string, title: string): boolean
  toggleTodo(id: string): boolean
  deleteTodo(id: string): boolean
  /** Merges a backup file in. Gives the number of live trips in the backup, or null when it is not a backup. */
  restore(text: string): number | null
  /** Brings in a trip from the import format. Gives the trip's id and the number of bookings, or null. */
  importTrip(text: string): { tripId: string; count: number } | null
}

export function tripActions(run: (change: Change, replaceUnreadable?: boolean) => boolean, makeId: () => string): TripActions {
  return {
    addTrip(name: string, start: string, end: string): string | null {
      const id = makeId()
      const ok = run((d, now) => addTrip(d, name, start, end, now, id))
      return ok ? id : null
    },
    
    updateTrip(id: string, name: string, start: string, end: string): boolean {
      return run((d, now) => updateTrip(d, id, name, start, end, now))
    },
    
    deleteTrip(id: string): boolean {
      return run((d, now) => deleteTrip(d, id, now))
    },
    
    addBooking(tripId: string, input: BookingInput): string | null {
      const id = makeId()
      const ok = run((d, now) => addBooking(d, tripId, input, now, id))
      return ok ? id : null
    },
    
    updateBooking(id: string, input: BookingInput): boolean {
      return run((d, now) => updateBooking(d, id, input, now))
    },
    
    deleteBooking(id: string): boolean {
      return run((d, now) => deleteBooking(d, id, now))
    },
    
    addTodo(tripId: string, title: string): boolean {
      const id = makeId()
      return run((d, now) => addTodo(d, tripId, title, now, id))
    },
    
    toggleTodo(id: string): boolean {
      return run((d, now) => toggleTodo(d, id, now))
    },
    
    deleteTodo(id: string): boolean {
      return run((d, now) => deleteTodo(d, id, now))
    },
    
    restore(text: string): number | null {
      let live = 0
      const ok = run((d, now) => {
        const backup = parseJson(text)
        live = backup.trips.filter((t) => t.deleted !== true).length
        // The backup wins: every record in it is stamped with now and merged first, so it beats anything changed
        // or deleted here since the backup was taken (mergeData keeps the first list's record on a tie).
        const at = now.toISOString()
        const stamped: TripData = {
          version: 1,
          trips: backup.trips.map((r) => ({ ...r, updatedAt: at })),
          bookings: backup.bookings.map((r) => ({ ...r, updatedAt: at })),
          todos: backup.todos.map((r) => ({ ...r, updatedAt: at })),
        }
        return mergeData(stamped, d)
      }, true)   // true: a restore may replace a trips file that could not be read
      return ok ? live : null
    },
    
    importTrip(text: string): { tripId: string; count: number } | null {
      let tripId = ''
      let count = 0
      const ok = run((d, now) => {
        const r = importTripFile(d, text, now, makeId)
        tripId = r.tripId
        count = r.count
        return r.data
      })
      return ok ? { tripId, count } : null
    }
  }
}
