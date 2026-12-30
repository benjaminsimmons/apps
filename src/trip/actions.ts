import type { BookingInput } from './bookings.ts'
import type { Change } from './useTrips.ts'
import { TripError, type TripData } from './types.ts'
import { parseJson, mergeData } from './transfer.ts'
import { importTrip as importTripFile } from './importFile.ts'
import { addTrip, updateTrip, deleteTrip, addTodo, toggleTodo, deleteTodo } from './trips.ts'
import { addPacking, copyPacking } from './packing.ts'
import { setBudget } from './costs.ts'
import { addBooking, updateBooking, deleteBooking } from './bookings.ts'
import type { Rec } from '../shared/records.ts'
import { addPage as addPageData, renamePage as renamePageData, deletePage as deletePageData, type SavedPage } from '../shared/savedPages.ts'
import { changedCount, putBack } from '../shared/answerUndo.ts'

/** Runs a change to the saved pages, turning its error into one the app shows. */
function pagesChange(change: () => SavedPage[]): SavedPage[] {
  try {
    return change()
  } catch (e) {
    throw new TripError(e instanceof Error ? e.message : String(e))
  }
}

const stampAll = <T extends Rec>(list: T[], at: string): T[] => list.map((r) => ({ ...r, updatedAt: at }))

export interface TripAnswerUndo {
  before: TripData
  after: TripData
}

export interface TripActions {
  /** Gives the new trip's id, or null when a check failed. */
  addTrip(name: string, start: string, end: string): string | null
  updateTrip(id: string, name: string, start: string, end: string): boolean
  /** Sets the trip's budget in dollars; null takes it off. */
  setBudget(id: string, budget: number | null): boolean
  deleteTrip(id: string): boolean
  /** Gives the new booking's id, or null when a check failed. */
  addBooking(tripId: string, input: BookingInput): string | null
  updateBooking(id: string, input: BookingInput): boolean
  deleteBooking(id: string): boolean
  addTodo(tripId: string, title: string): boolean
  addPacking(tripId: string, title: string): boolean
  /** Adds another trip's things to pack that this trip does not have. */
  copyPacking(tripId: string, fromTripId: string): boolean
  toggleTodo(id: string): boolean
  deleteTodo(id: string): boolean
  /** Merges a backup file in. Gives the number of live trips in the backup, or null when it is not a backup. */
  restore(text: string): number | null
  /** Brings in a trip from the import format. Gives the trip's id and the number of bookings, or null. */
  importTrip(text: string): { tripId: string; count: number } | null
  /** Applies a file Gemini wrote, as `restore` does. Gives how many records changed and what Undo needs, or null when it is not a Trip planner file. */
  applyAnswer(text: string): { count: number; undo: TripAnswerUndo } | null
  /** Puts back what the applied file changed and deletes what it added. */
  undoAnswer(undo: TripAnswerUndo): boolean
  /** Keeps a web page Gemini built, under a name. */
  savePage(name: string, html: string): boolean
  renamePage(id: string, name: string): boolean
  deletePage(id: string): boolean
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
    
    setBudget(id: string, budget: number | null): boolean {
      return run((d, now) => setBudget(d, id, budget, now))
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
    
    addPacking(tripId: string, title: string): boolean {
      return run((d, now) => addPacking(d, tripId, title, now, makeId))
    },
    
    copyPacking(tripId: string, fromTripId: string): boolean {
      return run((d, now) => copyPacking(d, tripId, fromTripId, now, makeId))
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
    },
    
    applyAnswer(text: string): { count: number; undo: TripAnswerUndo } | null {
      let result: { count: number; undo: TripAnswerUndo } | null = null
      const ok = run((d, now) => {
        const file = parseJson(text)
        const at = now.toISOString()
        const stamped: TripData = {
          version: 1,
          trips: stampAll(file.trips, at),
          bookings: stampAll(file.bookings, at),
          todos: stampAll(file.todos, at),
        }
        const after = mergeData(stamped, d)
        const count = changedCount(d.trips, after.trips) + changedCount(d.bookings, after.bookings) + changedCount(d.todos, after.todos)
        result = { count, undo: { before: d, after } }
        return after
      })
      return ok ? result : null
    },
    
    undoAnswer(undo: TripAnswerUndo): boolean {
      return run((d, now) => {
        const at = now.toISOString()
        const { before, after } = undo
        return {
          ...d,
          trips: putBack(before.trips, after.trips, d.trips, at),
          bookings: putBack(before.bookings, after.bookings, d.bookings, at),
          todos: putBack(before.todos, after.todos, d.todos, at),
        }
      })
    },
    
    savePage(name: string, html: string): boolean {
      const id = makeId()
      return run((d, now) => ({ ...d, pages: pagesChange(() => addPageData(d.pages, name, html, now, id)) }))
    },
    
    renamePage(id: string, name: string): boolean {
      return run((d, now) => ({ ...d, pages: pagesChange(() => renamePageData(d.pages, id, name, now)) }))
    },
    
    deletePage(id: string): boolean {
      return run((d, now) => ({ ...d, pages: pagesChange(() => deletePageData(d.pages, id, now)) }))
    }
  }
}
