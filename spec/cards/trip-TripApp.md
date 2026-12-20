# trip TripApp.tsx

**File:** `src/trip/TripApp.tsx`
**Tests:** `tests/trip-TripApp.test.tsx`
**Depends on:** `src/trip/views.ts`, `src/trip/useTrips.ts`, `src/trip/actions.ts`, `src/shared/ids.ts`, `src/shared/router.ts`, `src/shared/drawer.ts`, `src/trip/BookingForm.tsx`, `src/trip/TripPage.tsx`, `src/trip/NewTripPage.tsx`, `src/trip/TripTopBar.tsx`, `src/trip/TripMenu.tsx`, `src/trip/TripTransferPage.tsx`, `src/trip/TripSettingsView.tsx`, `src/trip/TripGuideView.tsx`, `src/trip/TripHowItWorksView.tsx`, `src/shared/gemini.ts`, `src/trip/emailRead.ts`, `src/shared/records.ts`, `src/shared/storage.ts`, `src/shared/driveStore.ts`, `src/trip/bookings.ts`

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
- **layout**: a `<div>` whose className is `planner`, plus ` menu-open` while the menu is open, holding `TripTopBar`, then `<div className="planner-body">` holding `TripMenu`, the backdrop (only while the menu is open), `<main id="main" className="planner-main" tabIndex={-1} inert={drawer.open}>`, then the booking form when it is open.
- **menu**: the menu's state is `const drawer = useDrawer(route, 'trip-menu')` from `../shared/drawer.ts`, which starts closed, closes on every page change and handles Escape. The top bar's button calls `drawer.toggle`, a menu link (`onPick`) calls `drawer.close`, and the backdrop calls `drawer.dismiss`. While it is open, `main` has `inert={drawer.open}` and so has the `BookingForm` (`inert={drawer.open}`), so Tab never reaches the page behind the menu. `main` also has `tabIndex={-1}`, so dismissing a notice can hand it the keyboard. No `menuOpen` state or Escape handler of its own.
- **loading**: until `api.loaded` is true, `main` shows only `<p role="status">` reading `Loading your trips…`.
- **pages**: `route.view` picks the page: `trip` (the live trip whose id is `route.id`), `new`, `transfer`, `settings`, `guide` or `how-it-works`. Anything else is the home page, which shows the next trip (the first of `liveTrips(data)` whose `end` is today or later, otherwise the last one), or the `new` page when there are no trips.
- **trip-page**: `TripPage` with the trip, or null when the address names one that is not live. `onForm(params)` goes to the trip's address with those params, and `onDeleted` goes to `'#/trip'`.
- **new-page**: `NewTripPage` with `first` true when there are no trips; `onMade(id)` goes to the new trip's page.
- **booking-form**: the address `routeHash({ app: 'trip', view: 'trip', id: trip.id, params: { booking: 'new', date } })` opens the form for a new booking on `date`; `params: { booking: id }` opens it for that live booking of the trip. The form is `<BookingForm key={…} trip={trip} booking={…} date={route.params.date ?? trip.start} readEmail={…} message={api.message} … />` with `key` `(route.params.booking ?? '') + (route.params.date ?? '')`. It shows only on a trip's page (including the home page showing a trip).
- **booking-actions**: `TripPage`'s `onForm` goes to those addresses (keeping `view: 'trip'` and the trip's id). Saving calls `actions.addBooking(trip.id, input)` for a new booking or `actions.updateBooking(id, input)`, and when that works goes back to the trip's address with no params. Deleting calls `actions.deleteBooking` and then goes back the same way. `Close` goes back the same way.
- **read-email-plain**: `readEmail` has no `try`/`catch`: errors from `askGemini` (such as `GEMINI_BAD_KEY`) pass through unchanged, and the booking form shows them.
- **read-email**: with a Gemini key, `readEmail(email)` asks `askGemini(fetchFn, geminiKey, bookingPrompt(email))` and gives `parseBookingReply(answer)`, rejecting with `new Error(NOTHING_FOUND)` when that is null. With no key (`''`) it is null.
- **transfer-page**: `TripTransferPage` with the data, `today` from `useTrips`, the actions and `api.message`.
- **settings-page**: `TripSettingsView` with `storeLabel={store.label}` and the store and key props passed through, `hasGeminiKey={geminiKey !== ''}`.
- **messages**: when `api.message` is not empty, the booking form is not open and the page is not `transfer` (which shows it under the button that failed), `main` starts with `<p role="alert" className="message">` with it and a `type="button"` button `Dismiss` that calls `api.clearMessage()`. When `api.saveState` is `'failed'`, `<p role="alert" className="message">` reading `Your last change could not be saved. Check where your trips are saved in Settings.`
- **page-change**: an effect on the page and the shown trip's id calls `api.clearMessage()`, so a message never follows you to another page.
- **current**: the menu's `current` is `'trip:' + trip.id` on a trip's page (including the home page showing a trip), otherwise the page's name.

## Out of scope
Choosing the storage (the app does that), the stylesheet.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { useEffect, useMemo, useState } from 'react'
=======
import { useEffect, useMemo } from 'react'
>>>>>>> REPLACE
<<<<<<< SEARCH
import { tripActions, type TripAnswerUndo } from './actions.ts'
=======
import { tripActions } from './actions.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
import { useDrawer } from '../shared/drawer.ts'
import type { Trip } from './types.ts'
import { BookingForm } from './BookingForm.tsx'
import { TripView } from './TripView.tsx'
=======
import { useDrawer } from '../shared/drawer.ts'
import { BookingForm } from './BookingForm.tsx'
import { TripPage } from './TripPage.tsx'
import { NewTripPage } from './NewTripPage.tsx'
>>>>>>> REPLACE
<<<<<<< SEARCH
import { TripForm } from './TripForm.tsx'
import { TripTransferView } from './TripTransferView.tsx'
=======
import { TripTransferPage } from './TripTransferPage.tsx'
>>>>>>> REPLACE
<<<<<<< SEARCH
import { TripHowItWorksView } from './TripHowItWorksView.tsx'
import { TodoList } from './TodoList.tsx'
import { TripTools } from './TripTools.tsx'
import { askGemini } from '../shared/gemini.ts'
import { bookingPrompt, parseBookingReply, NOTHING_FOUND } from './emailRead.ts'
import { exportJson, parseJson } from './transfer.ts'
import { AskAiPanel } from '../shared/AskAiPanel.tsx'
import { canParse } from '../shared/aiAnswer.ts'
import { tripContext } from './aiContext.ts'
import { live } from '../shared/records.ts'
import { downloadText } from '../shared/download.ts'
import { tripTodos } from './views.ts'
import type { TextStore } from '../shared/storage.ts'
=======
import { TripHowItWorksView } from './TripHowItWorksView.tsx'
import { askGemini } from '../shared/gemini.ts'
import { bookingPrompt, parseBookingReply, NOTHING_FOUND } from './emailRead.ts'
import { live } from '../shared/records.ts'
import type { TextStore } from '../shared/storage.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
  const actions = useMemo(() => tripActions(api.run, newId), [api.run])
  const [answerUndo, setAnswerUndo] = useState<TripAnswerUndo | null>(null)
  const drawer = useDrawer(route, 'trip-menu')
=======
  const actions = useMemo(() => tripActions(api.run, newId), [api.run])
  const drawer = useDrawer(route, 'trip-menu')
>>>>>>> REPLACE
<<<<<<< SEARCH
  const tripHash = (t: Trip, params: Record<string, string> = {}) => routeHash({ app: 'trip', view: 'trip', id: t.id, params })
  const back = () => { if (trip !== null) go(tripHash(trip)) }
=======
  const tripHash = (id: string, params: Record<string, string> = {}) => routeHash({ app: 'trip', view: 'trip', id, params })
  const back = () => { if (trip !== null) go(tripHash(trip.id)) }
>>>>>>> REPLACE
<<<<<<< SEARCH
  if (page === 'trip' && trip !== null) {
    content = (
      <TripView 
        data={data} 
        trip={trip} 
        today={today} 
        selectedId={booking?.id ?? null}
        onAddBooking={(date) => go(tripHash(trip, { booking: 'new', date }))}
        onOpenBooking={(id) => go(tripHash(trip, { booking: id }))}
      >
        <TripTools 
          key={trip.id} 
          trip={trip} 
          onSave={(n, s, e) => actions.updateTrip(trip.id, n, s, e)} 
          onDelete={() => { if (actions.deleteTrip(trip.id)) go('#/trip') }} 
        />
        <TodoList 
          todos={tripTodos(data, trip.id)} 
          onAdd={(t) => actions.addTodo(trip.id, t)} 
          onToggle={(id) => { actions.toggleTodo(id) }} 
          onDelete={(id) => { actions.deleteTodo(id) }} 
        />
      </TripView>
    )
  } else if (page === 'trip' && trip === null) {
    content = (
      <section aria-labelledby="view-title">
        <h1 id="view-title">Trip not found</h1>
        <p>This trip no longer exists.</p>
      </section>
    )
=======
  if (page === 'trip') {
    content = <TripPage data={data} trip={trip} today={today} actions={actions} selectedId={booking?.id ?? null}
      onForm={(params) => { if (trip !== null) go(tripHash(trip.id, params)) }} onDeleted={() => go('#/trip')} />
>>>>>>> REPLACE
<<<<<<< SEARCH
    content = (
      <section aria-labelledby="view-title">
        <h1 id="view-title">New trip</h1>
        <p>{trips.length === 0 ? 'Welcome. Make your first trip: give it a name and pick its first and last day.' : 'Give the trip a name and pick its first and last day.'}</p>
        <TripForm 
          idPrefix="new-trip" 
          name="" 
          start="" 
          end="" 
          submitLabel="Make trip" 
          onSave={(name, start, end) => {
            const id = actions.addTrip(name, start, end)
            if (id !== null) go(tripHash({ id, name, start, end, updatedAt: '' } as Trip))
            return id !== null
          }} 
        />
        <p>New here? <a href="#/trip/guide">Read the guide</a>.</p>
      </section>
    )
=======
    content = <NewTripPage first={trips.length === 0} actions={actions} onMade={(id) => go(tripHash(id))} />
>>>>>>> REPLACE
<<<<<<< SEARCH
    content = (
      <TripTransferView 
        onExport={() => {
          const todayStr = today
          downloadText(document, 'trip-backup-' + todayStr + '.json', exportJson(data), 'application/json')
        }}
        onRestore={(text) => actions.restore(text)}
        onImport={(text) => actions.importTrip(text)}
        message={api.message}
        aiPanel={<AskAiPanel appName="Trip planner" schemaUrl={new URL('schemas/trip.schema.json', document.baseURI).href} task="change-data" current={data} context={tripContext(data)} askGemini={props.geminiKey === '' ? undefined : (prompt: string) => askGemini(props.fetchFn, props.geminiKey, prompt)} isFile={canParse(parseJson)} today={today} onApply={(text: string) => { const r = actions.applyAnswer(text); if (r === null) return null; setAnswerUndo(r.undo); return r.count }} onUndo={() => { if (answerUndo === null || !actions.undoAnswer(answerUndo)) return false; setAnswerUndo(null); return true }} pages={data.pages} onSavePage={actions.savePage} onRenamePage={actions.renamePage} onDeletePage={actions.deletePage} />}
      />
    )
=======
    content = <TripTransferPage data={data} today={today} actions={actions} message={api.message} geminiKey={props.geminiKey} fetchFn={props.fetchFn} />
>>>>>>> REPLACE
```
