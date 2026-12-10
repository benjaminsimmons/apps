import type { BookingInput } from './bookings.ts'
import type { Change } from './useTrips.ts'
import { addTrip as tripsAddTrip, updateTrip, deleteTrip, addTodo, toggleTodo, deleteTodo } from './trips.ts'
import { addBooking as bookingsAddBooking, updateBooking, deleteBooking } from './bookings.ts'
import { parseJson, mergeData } from './transfer.ts'
import { importTrip as importTripFile } from './importFile.ts'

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

export function tripActions(run: (change: Change) => boolean, makeId: () => string): TripActions {
  return {
    addTrip(name, start, end) {
      const id = makeId()
      const ok = run((d, now) => tripsAddTrip(d, name, start, end, now, id))
      return ok ? id : null
    },
    
    updateTrip(id, name, start, end) {
      return run((d, now) => updateTrip(d, id, name, start, end, now))
    },
    
    deleteTrip(id) {
      return run((d, now) => deleteTrip(d, id, now))
    },
    
    addBooking(tripId, input) {
      const id = makeId()
      const ok = run((d, now) => bookingsAddBooking(d, tripId, input, now, id))
      return ok ? id : null
    },
    
    updateBooking(id, input) {
      return run((d, now) => updateBooking(d, id, input, now))
    },
    
    deleteBooking(id) {
      return run((d, now) => deleteBooking(d, id, now))
    },
    
    addTodo(tripId, title) {
      return run((d, now) => addTodo(d, tripId, title, now, makeId()))
    },
    
    toggleTodo(id) {
      return run((d, now) => toggleTodo(d, id, now))
    },
    
    deleteTodo(id) {
      return run((d, now) => deleteTodo(d, id, now))
    },
    
    restore(text) {
      let live = 0
      const ok = run((d) => {
        const backup = parseJson(text)
        live = backup.trips.filter((t) => t.deleted !== true).length
        return mergeData(d, backup)
      })
      return ok ? live : null
    },
    
    importTrip(text) {
      let tripId = ''
      let count = 0
      const ok = run((d, now) => {
        const r = importTripFile(d, text, now, makeId)
        tripId = r.tripId
        count = r.count
        return r.data
      })
      return ok ? { tripId, count } : null
    },
  }
}
