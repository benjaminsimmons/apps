# trip TripApp.tsx

**File:** `src/trip/TripApp.tsx`
**Tests:** `tests/trip-TripApp.test.tsx`
**Depends on:** `src/shared/storage.ts`, `src/shared/router.ts`, `src/shared/records.ts`, `src/shared/ids.ts`, `src/shared/download.ts`, `src/shared/gemini.ts`, `src/shared/driveStore.ts`, `src/trip/types.ts`, `src/trip/bookings.ts`, `src/trip/views.ts`, `src/trip/transfer.ts`, `src/trip/emailRead.ts`, `src/trip/useTrips.ts`, `src/trip/actions.ts`, `src/trip/TripTopBar.tsx`, `src/trip/TripMenu.tsx`, `src/trip/TripForm.tsx`, `src/trip/TripTools.tsx`, `src/trip/TodoList.tsx`, `src/trip/TripView.tsx`, `src/trip/BookingForm.tsx`, `src/trip/TripTransferView.tsx`, `src/trip/TripSettingsView.tsx`, `src/trip/TripGuideView.tsx`, `src/trip/TripHowItWorksView.tsx`

## Purpose
The Trip planner's page: the top bar, the side menu, the page the address names, and the booking form beside it.
It works like the Planner's page, so the two apps feel the same.

## Interface
```ts
import type { JSX } from 'react'
import type { FetchLike } from '../shared/driveStore.ts'
import type { Route } from '../shared/router.ts'
import type { TextStore } from '../shared/storage.ts'

export interface TripAppProps {
  store: TextStore
  route: Route
  canUseFolder: boolean
  onUseBrowser: () => void
  onUseFolder: () => void
  onUseDrive: (() => void) | null
  geminiKey: string
  onGeminiKey: (key: string) => void
  go: (hash: string) => void
  fetchFn: FetchLike
  /** For tests; the hook's own clock when not given. */
  clock?: () => Date
}

export function TripApp(props: TripAppProps): JSX.Element
```

## Rules
- **layout**: a `<div>` whose className is `planner`, plus ` menu-open` while the menu is open, holding `TripTopBar`, then `<div className="planner-body">` holding `TripMenu`, the backdrop (only while the menu is open), `<main id="main" className="planner-main">`, then the booking form when it is open.
- **menu**: the menu starts closed; the top bar's button opens and closes it; it closes when a menu link is clicked (`onPick`), when the backdrop is clicked, and when Escape is pressed while it is open.
- **loading**: until `api.loaded` is true, `main` shows only `<p role="status">` reading `Loading your trips…`.
- **pages**: `route.view` picks the page: `trip` (the live trip whose id is `route.id`), `new`, `transfer`, `settings`, `guide` or `how-it-works`. Anything else is the home page, which shows the next trip (the first of `liveTrips(data)` whose `end` is today or later, otherwise the last one), or the `new` page when there are no trips.
- **trip-page**: a trip's page is `TripView`, with children `<TripTools key={trip.id} …/>` (saving calls `actions.updateTrip`; deleting calls `actions.deleteTrip` and, when that returns true, goes to `'#/trip'`) then `TodoList` with `tripTodos(data, trip.id)` and `actions.addTodo`, `toggleTodo` and `deleteTodo`.
- **missing-trip**: a `trip` page whose id is not a live trip shows `<h1 id="view-title">` reading `Trip not found` and a `<p>` reading `This trip no longer exists.`, inside `<section aria-labelledby="view-title">`.
- **new-page**: `<section aria-labelledby="view-title">` with `<h1 id="view-title">` reading `New trip`; a `<p>` reading `Give the trip a name and pick its first and last day.`, or, with no trips yet, `Welcome. Make your first trip: give it a name and pick its first and last day.`; then `<TripForm idPrefix="new-trip" name="" start="" end="" submitLabel="Make trip" … />`, whose save calls `actions.addTrip` and, when that gives an id, goes to that trip's page; then a `<p>` reading `New here? ` followed by `<a href="#/trip/guide">Read the guide</a>`.
- **booking-form**: the address `routeHash({ app: 'trip', view: 'trip', id: trip.id, params: { booking: 'new', date } })` opens the form for a new booking on `date`; `params: { booking: id }` opens it for that live booking of the trip. The form is `<BookingForm key={…} trip={trip} booking={…} date={route.params.date ?? trip.start} readEmail={…} message={api.message} … />` with `key` `(route.params.booking ?? '') + (route.params.date ?? '')`. It shows only on a trip's page (including the home page showing a trip).
- **booking-actions**: `TripView`'s `onAddBooking(date)` and `onOpenBooking(id)` go to those addresses (keeping `view: 'trip'` and the trip's id). Saving calls `actions.addBooking(trip.id, input)` for a new booking or `actions.updateBooking(id, input)`, and when that works goes back to the trip's address with no params. Deleting calls `actions.deleteBooking` and then goes back the same way. `Close` goes back the same way.
- **read-email-plain**: `readEmail` is written exactly as in the Shape, with no `try`/`catch`: errors from `askGemini` (such as `GEMINI_BAD_KEY`) pass through unchanged, and the booking form shows them.
- **read-email**: with a Gemini key, `readEmail(email)` asks `askGemini(fetchFn, geminiKey, bookingPrompt(email))` and gives `parseBookingReply(answer)`, rejecting with `new Error(NOTHING_FOUND)` when that is null. With no key (`''`) it is null.
- **transfer-page**: `TripTransferView` with `onExport` saving `exportJson(data)` as `'trip-backup-' + today + '.json'` (`application/json`), where `today` is the one from `useTrips` (the local day from the clock prop); never `new Date()` or `toISOString` for the name, which gives the wrong day early in the morning or late at night with `downloadText(document, …)`, `onRestore={actions.restore}`, `onImport={actions.importTrip}` and `message={api.message}`. Neither calls `go`: the page stays on Import and export, so its status line (`Backup restored: …` or `Trip imported with …`) is seen; the trips are in the menu.
- **settings-page**: `TripSettingsView` with `storeLabel={store.label}` and the store and key props passed through, `hasGeminiKey={geminiKey !== ''}`.
- **messages**: when `api.message` is not empty, the booking form is not open and the page is not `transfer` (which shows it under the button that failed), `main` starts with `<p role="alert" className="message">` with it and a `type="button"` button `Dismiss` that calls `api.clearMessage()`. When `api.saveState` is `'failed'`, `<p role="alert" className="message">` reading `Your last change could not be saved. Check where your trips are saved in Settings.`
- **page-change**: an effect on the page and the shown trip's id calls `api.clearMessage()`, so a message never follows you to another page.
- **current**: the menu's `current` is `'trip:' + trip.id` on a trip's page (including the home page showing a trip), otherwise the page's name.

## Shape
```tsx
export function TripApp(props: TripAppProps): JSX.Element {
  const { store, route, go } = props
  const api = useTrips(store, props.clock)
  const { data, today } = api
  const actions = useMemo(() => tripActions(api.run, newId), [api.run])
  const [menuOpen, setMenuOpen] = useState(false)
  const trips = liveTrips(data)
  const known = ['trip', 'new', 'transfer', 'settings', 'guide', 'how-it-works']
  const view = known.includes(route.view) ? route.view : ''
  const next = trips.find((t) => t.end >= today) ?? trips.at(-1) ?? null
  const trip = view === 'trip' ? trips.find((t) => t.id === route.id) ?? null : view === '' ? next : null
  const page = view === '' ? (trip === null ? 'new' : 'trip') : view
  const param = route.params.booking ?? null
  const booking = trip === null || param === null ? null : live(data.bookings).find((b) => b.id === param && b.tripId === trip.id) ?? null
  const formOpen = page === 'trip' && trip !== null && (param === 'new' || booking !== null)
  const tripHash = (t: Trip, params: Record<string, string> = {}) => routeHash({ app: 'trip', view: 'trip', id: t.id, params })
  const back = () => { if (trip !== null) go(tripHash(trip)) }
  const clearMessage = api.clearMessage
  useEffect(() => { clearMessage() }, [page, trip?.id, clearMessage])
  const readEmail = props.geminiKey === '' ? null : async (email: string): Promise<Partial<BookingInput>> => {
    const answer = await askGemini(props.fetchFn, props.geminiKey, bookingPrompt(email))
    const fields = parseBookingReply(answer)
    if (fields === null) throw new Error(NOTHING_FOUND)
    return fields
  }
  const saveBooking = (input: BookingInput): boolean => {
    if (trip === null) return false
    const ok = booking === null ? actions.addBooking(trip.id, input) !== null : actions.updateBooking(booking.id, input)
    if (ok) back()
    return ok
  }
  const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape' && menuOpen) setMenuOpen(false) }

  // `content` starts as null, so it is always assigned (TypeScript refuses `let content: JSX.Element` with no value);
  // every page branch below sets it.
  let content: JSX.Element | null = null
  // one branch per page, as in the rules; the trip page:
  // <TripView data={data} trip={trip} today={today} selectedId={booking?.id ?? null}
  //   onAddBooking={(date) => go(tripHash(trip, { booking: 'new', date }))} onOpenBooking={(id) => go(tripHash(trip, { booking: id }))}>
  //   <TripTools key={trip.id} trip={trip} onSave={(n, s, e) => actions.updateTrip(trip.id, n, s, e)} onDelete={() => { if (actions.deleteTrip(trip.id)) go('#/trip') }} />
  //   <TodoList todos={tripTodos(data, trip.id)} onAdd={(t) => actions.addTodo(trip.id, t)} onToggle={(id) => { actions.toggleTodo(id) }} onDelete={(id) => { actions.deleteTodo(id) }} />
  // </TripView>

  return (
    <div className={menuOpen ? 'planner menu-open' : 'planner'} onKeyDown={onKeyDown}>
      <TripTopBar menuOpen={menuOpen} onMenu={() => setMenuOpen(!menuOpen)} saveState={api.saveState} />
      <div className="planner-body">
        <TripMenu data={data} today={today} current={page === 'trip' && trip !== null ? 'trip:' + trip.id : page} onPick={() => setMenuOpen(false)} />
        {menuOpen && <div className="backdrop" aria-hidden="true" onClick={() => setMenuOpen(false)} />}
        <main id="main" className="planner-main">
          {api.message !== '' && !formOpen && <p role="alert" className="message">{api.message} <button type="button" onClick={api.clearMessage}>Dismiss</button></p>}
          {api.saveState === 'failed' && <p role="alert" className="message">Your last change could not be saved. Check where your trips are saved in Settings.</p>}
          {api.loaded ? content : <p role="status">Loading your trips…</p>}
        </main>
        {formOpen && trip !== null && (
          <BookingForm key={(route.params.booking ?? '') + (route.params.date ?? '')} trip={trip} booking={booking}
            date={route.params.date ?? trip.start} readEmail={readEmail} message={api.message}
            onSave={saveBooking} onDelete={() => { if (booking !== null && actions.deleteBooking(booking.id)) back() }} onClose={back} />
        )}
      </div>
    </div>
  )
}
```
`KeyboardEvent` is React's (`import { type KeyboardEvent, useEffect, useMemo, useState } from 'react'`); `live` comes from `../shared/records.ts`; `newId` from `../shared/ids.ts`; `Trip` from `./types.ts`; `BookingInput` from `./bookings.ts`.

## Out of scope
Choosing the storage (the app does that), the stylesheet.
