# trip actions.ts

**File:** `src/trip/actions.ts`
**Tests:** `tests/trip-actions.test.ts`
**Depends on:** `src/trip/types.ts`, `src/trip/trips.ts`, `src/trip/bookings.ts`, `src/trip/transfer.ts`, `src/trip/importFile.ts`, `src/trip/useTrips.ts`, `src/shared/records.ts`, `src/shared/savedPages.ts`, `src/shared/answerUndo.ts`

## Purpose
The Trip planner's actions, each one a call to `run` with a change from the data modules, so the page never
changes data itself.

## Interface
```ts
import type { BookingInput } from './bookings.ts'
import type { Change } from './useTrips.ts'
import type { TripData } from './types.ts'

/** What Undo needs after Gemini's changes were applied: the data just before and just after. */
export interface TripAnswerUndo {
  before: TripData
  after: TripData
}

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
  /** Applies a file Gemini wrote, as `restore` does. Gives how many records changed and what Undo needs, or null when it is not a Trip planner file. */
  applyAnswer(text: string): { count: number; undo: TripAnswerUndo } | null
  /** Puts back what the applied file changed and deletes what it added. */
  undoAnswer(undo: TripAnswerUndo): boolean
  /** Keeps a web page Gemini built, under a name. */
  savePage(name: string, html: string): boolean
  renamePage(id: string, name: string): boolean
  deletePage(id: string): boolean
}

export function tripActions(run: (change: Change, replaceUnreadable?: boolean) => boolean, makeId: () => string): TripActions
```

## Rules
- **imports**: the file's imports are exactly these lines and no others:
  ```ts
  import type { BookingInput } from './bookings.ts'
  import type { Change } from './useTrips.ts'
  import { TripError, type TripData } from './types.ts'
  import { parseJson, mergeData } from './transfer.ts'
  import { importTrip as importTripFile } from './importFile.ts'
  import { addTrip, updateTrip, deleteTrip, addTodo, toggleTodo, deleteTodo } from './trips.ts'
  import { addBooking, updateBooking, deleteBooking } from './bookings.ts'
  import type { Rec } from '../shared/records.ts'
  import { addPage as addPageData, renamePage as renamePageData, deletePage as deletePageData, type SavedPage } from '../shared/savedPages.ts'
  import { changedCount, putBack } from '../shared/answerUndo.ts'
  ```
- **apply-answer**: `applyAnswer` and `undoAnswer` are written exactly as in the Shape ("Apps: the Ask an AI panel in every app, adding Planner and Trip planner"). Like `restore`, Gemini's file wins: its records are stamped with `now` and merged first. `count` is the sum of `changedCount(before, after)` over trips, bookings and to-dos. `undoAnswer` runs `putBack` on each of those lists, so what changed goes back and what was added is deleted. Saved pages are never touched.
- **pages**: `savePage`, `renamePage` and `deletePage` are written exactly as in the Shape: each sets `pages` to the result of the data function from `../shared/savedPages.ts`, run inside `pagesChange`, which rethrows its error as a `TripError` so `run` shows the message and gives false. `savePage` makes the page's id with `makeId()` before calling `run`.
- **add-trip**: `addTrip` makes one id with `makeId()` before calling `run`, runs `(d, now) => addTrip(d, name, start, end, now, id)`, and gives the id when `run` returns true, otherwise null.
- **update-delete**: `updateTrip`, `deleteTrip`, `updateBooking`, `deleteBooking`, `addTodo`, `toggleTodo` and `deleteTodo` each return what `run` returns, running the function of the same name from `trips.ts` or `bookings.ts` with `now`; `addTodo` makes its id with `makeId()`.
- **add-booking**: `addBooking` works like `addTrip`, with `addBooking(d, tripId, input, now, id)`.
- **restore**: `restore` runs the change in the Shape with `run(change, true)`, so it can replace a trips file that could not be read (every other action calls `run` with the change alone): the backup's records, stamped with `now`, are merged first with `mergeData(stamped, d)`, so every trip in the backup comes back as it was, even one deleted or changed here after the backup was taken. `parseJson` throws a `TripError`, so a bad file shows its message. It gives the number of trips in the backup that are not deleted when `run` returns true, otherwise null.
- **import**: `importTrip` runs `(d, now) => { const r = importTrip(d, text, now, makeId); … return r.data }`, keeping `r.tripId` and `r.count` from inside the change, and gives `{ tripId, count }` when `run` returns true, otherwise null. (Import the module's function under another name, `importTrip as importTripFile`, so the names do not clash.)

## Shape
`restore` and `importTrip` are written exactly like this; the parse and the import happen inside the change
given to `run`, so `run` catches the `TripError` and shows its message. Never wrap `run` in `try`.
```ts
restore(text) {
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
applyAnswer(text) {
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
undoAnswer(undo) {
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
savePage(name, html) {
  const id = makeId()
  return run((d, now) => ({ ...d, pages: pagesChange(() => addPageData(d.pages, name, html, now, id)) }))
},
renamePage(id, name) {
  return run((d, now) => ({ ...d, pages: pagesChange(() => renamePageData(d.pages, id, name, now)) }))
},
deletePage(id) {
  return run((d, now) => ({ ...d, pages: pagesChange(() => deletePageData(d.pages, id, now)) }))
},
```
with, above `export function tripActions`:
```ts
/** Runs a change to the saved pages, turning its error into one the app shows. */
function pagesChange(change: () => SavedPage[]): SavedPage[] {
  try {
    return change()
  } catch (e) {
    throw new TripError(e instanceof Error ? e.message : String(e))
  }
}
const stampAll = <T extends Rec>(list: T[], at: string): T[] => list.map((r) => ({ ...r, updatedAt: at }))
```
Only `pagesChange` catches, to rethrow as a `TripError`.

## Out of scope
Showing messages (the hook does that).
