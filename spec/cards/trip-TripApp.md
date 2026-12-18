# trip TripApp.tsx

**File:** `src/trip/TripApp.tsx`
**Tests:** `tests/trip-TripApp.test.tsx`
**Depends on:** `src/shared/AskAiPanel.tsx`, `src/shared/aiAnswer.ts`, `src/trip/aiContext.ts`, `src/shared/storage.ts`, `src/shared/router.ts`, `src/shared/records.ts`, `src/shared/ids.ts`, `src/shared/download.ts`, `src/shared/gemini.ts`, `src/shared/driveStore.ts`, `src/trip/types.ts`, `src/trip/bookings.ts`, `src/trip/views.ts`, `src/trip/transfer.ts`, `src/trip/emailRead.ts`, `src/trip/useTrips.ts`, `src/trip/actions.ts`, `src/trip/TripTopBar.tsx`, `src/trip/TripMenu.tsx`, `src/trip/TripForm.tsx`, `src/trip/TripTools.tsx`, `src/trip/TodoList.tsx`, `src/trip/TripView.tsx`, `src/trip/BookingForm.tsx`, `src/trip/TripTransferView.tsx`, `src/trip/TripSettingsView.tsx`, `src/trip/TripGuideView.tsx`, `src/trip/TripHowItWorksView.tsx`, `src/shared/drawer.ts`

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
- **trip-page**: a trip's page is `TripView`, with children `<TripTools key={trip.id} …/>` (saving calls `actions.updateTrip`; deleting calls `actions.deleteTrip` and, when that returns true, goes to `'#/trip'`) then `TodoList` with `tripTodos(data, trip.id)` and `actions.addTodo`, `toggleTodo` and `deleteTodo`.
- **missing-trip**: a `trip` page whose id is not a live trip shows `<h1 id="view-title">` reading `Trip not found` and a `<p>` reading `This trip no longer exists.`, inside `<section aria-labelledby="view-title">`.
- **new-page**: `<section aria-labelledby="view-title">` with `<h1 id="view-title">` reading `New trip`; a `<p>` reading `Give the trip a name and pick its first and last day.`, or, with no trips yet, `Welcome. Make your first trip: give it a name and pick its first and last day.`; then `<TripForm idPrefix="new-trip" name="" start="" end="" submitLabel="Make trip" … />`, whose save calls `actions.addTrip` and, when that gives an id, goes to that trip's page; then a `<p>` reading `New here? ` followed by `<a href="#/trip/guide">Read the guide</a>`.
- **booking-form**: the address `routeHash({ app: 'trip', view: 'trip', id: trip.id, params: { booking: 'new', date } })` opens the form for a new booking on `date`; `params: { booking: id }` opens it for that live booking of the trip. The form is `<BookingForm key={…} trip={trip} booking={…} date={route.params.date ?? trip.start} readEmail={…} message={api.message} … />` with `key` `(route.params.booking ?? '') + (route.params.date ?? '')`. It shows only on a trip's page (including the home page showing a trip).
- **booking-actions**: `TripView`'s `onAddBooking(date)` and `onOpenBooking(id)` go to those addresses (keeping `view: 'trip'` and the trip's id). Saving calls `actions.addBooking(trip.id, input)` for a new booking or `actions.updateBooking(id, input)`, and when that works goes back to the trip's address with no params. Deleting calls `actions.deleteBooking` and then goes back the same way. `Close` goes back the same way.
- **read-email-plain**: `readEmail` is written exactly as in the Shape, with no `try`/`catch`: errors from `askGemini` (such as `GEMINI_BAD_KEY`) pass through unchanged, and the booking form shows them.
- **read-email**: with a Gemini key, `readEmail(email)` asks `askGemini(fetchFn, geminiKey, bookingPrompt(email))` and gives `parseBookingReply(answer)`, rejecting with `new Error(NOTHING_FOUND)` when that is null. With no key (`''`) it is null.
- **transfer-page**: `TripTransferView` with `onExport` saving `exportJson(data)` as `'trip-backup-' + today + '.json'` (`application/json`), where `today` is the one from `useTrips` (the local day from the clock prop); never `new Date()` or `toISOString` for the name, which gives the wrong day early in the morning or late at night with `downloadText(document, …)`, `onRestore={actions.restore}`, `onImport={actions.importTrip}` and `message={api.message}`. Neither calls `go`: the page stays on Import and export, so its status line (`Backup restored: …` or `Trip imported with …`) is seen; the trips are in the menu.
- **ai-current**: the `AskAiPanel` gets `current={data}`, written straight before `context=`, so it can list Gemini's changes for picking ("Apps: Ask an AI shows each of Gemini's changes so you pick which to apply"). Nothing else in the file changes.
- **ai-panel**: the transfer page passes `aiPanel={<AskAiPanel appName="Trip planner" schemaUrl={new URL('schemas/trip.schema.json', document.baseURI).href} task="change-data" current={data} context={tripContext(data)} askGemini={props.geminiKey === '' ? undefined : (prompt: string) => askGemini(props.fetchFn, props.geminiKey, prompt)} isFile={canParse(parseJson)} today={today} onApply={(text: string) => { const r = actions.applyAnswer(text); if (r === null) return null; setAnswerUndo(r.undo); return r.count }} onUndo={() => { if (answerUndo === null || !actions.undoAnswer(answerUndo)) return false; setAnswerUndo(null); return true }} pages={data.pages} onSavePage={actions.savePage} onRenamePage={actions.renamePage} onDeletePage={actions.deletePage} />}` to `TripTransferView` ("Apps: the Ask an AI panel in every app, adding Planner and Trip planner"). `answerUndo` is one line near the top of `TripApp`, straight after `const actions = useMemo(...)`: `const [answerUndo, setAnswerUndo] = useState<TripAnswerUndo | null>(null)`, never inside a page's branch, an `if` or a callback, and never `React.useState`. Import `AskAiPanel` from `'../shared/AskAiPanel.tsx'`, `canParse` from `'../shared/aiAnswer.ts'`, `tripContext` from `'./aiContext.ts'`, `parseJson` with `exportJson` from `'./transfer.ts'`, and `type TripAnswerUndo` with `tripActions` from `'./actions.ts'`.
- **settings-page**: `TripSettingsView` with `storeLabel={store.label}` and the store and key props passed through, `hasGeminiKey={geminiKey !== ''}`.
- **messages**: when `api.message` is not empty, the booking form is not open and the page is not `transfer` (which shows it under the button that failed), `main` starts with `<p role="alert" className="message">` with it and a `type="button"` button `Dismiss` that calls `api.clearMessage()`. When `api.saveState` is `'failed'`, `<p role="alert" className="message">` reading `Your last change could not be saved. Check where your trips are saved in Settings.`
- **page-change**: an effect on the page and the shown trip's id calls `api.clearMessage()`, so a message never follows you to another page.
- **current**: the menu's `current` is `'trip:' + trip.id` on a trip's page (including the home page showing a trip), otherwise the page's name.

## Shape
The whole file, exactly:
```tsx
import { useEffect, useMemo, useState } from 'react'
import type { JSX } from 'react'
import { liveTrips } from './views.ts'
import { useTrips } from './useTrips.ts'
import { tripActions, type TripAnswerUndo } from './actions.ts'
import { newId } from '../shared/ids.ts'
import { routeHash } from '../shared/router.ts'
import { useDrawer } from '../shared/drawer.ts'
import type { Trip } from './types.ts'
import { BookingForm } from './BookingForm.tsx'
import { TripView } from './TripView.tsx'
import { TripTopBar } from './TripTopBar.tsx'
import { TripMenu } from './TripMenu.tsx'
import { TripForm } from './TripForm.tsx'
import { TripTransferView } from './TripTransferView.tsx'
import { TripSettingsView } from './TripSettingsView.tsx'
import { TripGuideView } from './TripGuideView.tsx'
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
import type { FetchLike } from '../shared/driveStore.ts'
import type { BookingInput } from './bookings.ts'

export interface TripAppProps {
  store: TextStore
  route: { app: string; view: string; id: string | null; params: Record<string, string> }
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

export function TripApp(props: TripAppProps): JSX.Element {
  const { store, route, go } = props
  const api = useTrips(store, props.clock)
  const { data, today } = api
  const actions = useMemo(() => tripActions(api.run, newId), [api.run])
  const [answerUndo, setAnswerUndo] = useState<TripAnswerUndo | null>(null)
  const drawer = useDrawer(route, 'trip-menu')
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
  

  // `content` starts as null, so it is always assigned (TypeScript refuses `let content: JSX.Element` with no value);
  // every page branch below sets it.
  let content: JSX.Element | null = null
  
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
  } else if (page === 'new') {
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
  } else if (page === 'transfer') {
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
  } else if (page === 'settings') {
    content = (
      <TripSettingsView 
        storeLabel={store.label} 
        canUseFolder={props.canUseFolder}
        onUseBrowser={props.onUseBrowser}
        onUseFolder={props.onUseFolder}
        onUseDrive={props.onUseDrive}
        hasGeminiKey={props.geminiKey !== ''}
        onGeminiKey={props.onGeminiKey}
      />
    )
  } else if (page === 'guide') {
    content = <TripGuideView />
  } else if (page === 'how-it-works') {
    content = <TripHowItWorksView />
  }

  return (
    <div className={drawer.open ? 'planner menu-open' : 'planner'}>
      <TripTopBar menuOpen={drawer.open} onMenu={drawer.toggle} saveState={api.saveState} />
      <div className="planner-body">
        <TripMenu 
          data={data} 
          today={today} 
          current={page === 'trip' && trip !== null ? 'trip:' + trip.id : page} 
          onPick={drawer.close} 
        />
        {drawer.open && <div className="backdrop" aria-hidden="true" onClick={drawer.dismiss} />}
        <main id="main" className="planner-main" tabIndex={-1} inert={drawer.open}>
          {api.message !== '' && !formOpen && page !== 'transfer' && <p role="alert" className="message">{api.message} <button type="button" onClick={api.clearMessage}>Dismiss</button></p>}
          {api.saveState === 'failed' && <p role="alert" className="message">Your last change could not be saved. Check where your trips are saved in Settings.</p>}
          {api.loaded ? content : <p role="status">Loading your trips…</p>}
        </main>
        {formOpen && trip !== null && (
          <BookingForm 
            key={(route.params.booking ?? '') + (route.params.date ?? '')} 
            trip={trip} 
            booking={booking}
            date={route.params.date ?? trip.start} 
            readEmail={readEmail} 
            message={api.message}
            onSave={saveBooking} 
            onDelete={() => { if (booking !== null && actions.deleteBooking(booking.id)) back() }} 
            onClose={back} 
            inert={drawer.open}
          />
        )}
      </div>
    </div>
  )
}
```
React's hooks come from `import { useEffect, useMemo, useState } from 'react'` (the menu's state is in `useDrawer`; the one `useState` is `answerUndo`); `live` comes from `../shared/records.ts`; `newId` from `../shared/ids.ts`; `Trip` from `./types.ts`; `BookingInput` from `./bookings.ts`.

`useDrawer` comes from `../shared/drawer.ts` (`import { useDrawer } from '../shared/drawer.ts'`).

## Out of scope
Choosing the storage (the app does that), the stylesheet.
