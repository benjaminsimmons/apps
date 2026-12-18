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
