import { useEffect, useMemo, useState } from 'react'
import type { JSX } from 'react'
import { liveTrips } from './views.ts'
import { useTrips } from './useTrips.ts'
import { tripActions } from './actions.ts'
import { newId } from '../shared/ids.ts'
import { routeHash } from '../shared/router.ts'
import { useDrawer } from '../shared/drawer.ts'
import { BookingForm } from './BookingForm.tsx'
import { TripPage } from './TripPage.tsx'
import { NewTripPage } from './NewTripPage.tsx'
import { TripTopBar } from './TripTopBar.tsx'
import { TripMenu } from './TripMenu.tsx'
import { TripTransferPage } from './TripTransferPage.tsx'
import { TripSettingsView } from './TripSettingsView.tsx'
import { TripGuideView } from './TripGuideView.tsx'
import { TripHowItWorksView } from './TripHowItWorksView.tsx'
import { askGemini } from '../shared/gemini.ts'
import { bookingPrompt, parseBookingReply, NOTHING_FOUND } from './emailRead.ts'
import { live } from '../shared/records.ts'
import type { TextStore } from '../shared/storage.ts'
import type { SharingApi } from '../shared/sharing.ts'
import { SharePanel } from '../shared/SharePanel.tsx'
import { AcceptShareView } from '../shared/AcceptShareView.tsx'
import { ChangesPage } from '../shared/ChangesPage.tsx'
import { ShareProvider } from '../shared/ShareContext.tsx'
import { SHARE_TRIPS } from './shareTrips.ts'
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
  /** Sharing with other people through Google Drive; null or not given when the app is not saved in Drive. */
  sharing?: SharingApi | null
  /** For tests; the hook's own clock when not given. */
  clock?: () => Date
}

export function TripApp(props: TripAppProps): JSX.Element {
  const { store, route, go } = props
  const api = useTrips(store, props.clock, props.sharing)
  const { data, today } = api
  const actions = useMemo(() => tripActions(api.run, newId), [api.run])
  const drawer = useDrawer(route, 'trip-menu')
  const trips = liveTrips(data)
  const known = ['trip', 'new', 'transfer', 'settings', 'guide', 'how-it-works', 'accept', 'changes']
  const view = known.includes(route.view) ? route.view : ''
  const next = trips.find((t) => t.end >= today) ?? trips.at(-1) ?? null
  const trip = view === 'trip' ? trips.find((t) => t.id === route.id) ?? null : view === '' ? next : null
  const page = view === '' ? (trip === null ? 'new' : 'trip') : view
  const param = route.params.booking ?? null
  const booking = trip === null || param === null ? null : live(data.bookings).find((b) => b.id === param && b.tripId === trip.id) ?? null
  const formOpen = page === 'trip' && trip !== null && (param === 'new' || booking !== null)
  const tripHash = (id: string, params: Record<string, string> = {}) => routeHash({ app: 'trip', view: 'trip', id, params })
  const back = () => { if (trip !== null) go(tripHash(trip.id)) }
  const clearMessage = api.clearMessage
  // What happened to the last booking, said on the trip's page once its form has closed.
  const place = page + ':' + (trip?.id ?? '')
  const [last, setLast] = useState({ said: '', place })
  const setSaid = (said: string) => setLast({ said, place })
  if (last.place !== place) setLast({ said: '', place })
  useEffect(() => {
    if (last.said === '') return
    const timer = window.setTimeout(() => setLast((now) => (now === last ? { ...last, said: '' } : now)), 8000)
    return () => window.clearTimeout(timer)
  }, [last])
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
    if (ok) {
      setSaid('Saved: ' + input.title.trim() + '.')
      back()
    }
    return ok
  }
  

  // `content` starts as null, so it is always assigned (TypeScript refuses `let content: JSX.Element` with no value);
  // every page branch below sets it.
  let content: JSX.Element | null = null
  
  if (page === 'trip') {
    content = <TripPage data={data} trip={trip} today={today} actions={actions} selectedId={booking?.id ?? null}
      onForm={(params) => { setSaid(''); if (trip !== null) go(tripHash(trip.id, params)) }} onDeleted={() => go('#/trip')} />
  } else if (page === 'new') {
    content = <NewTripPage first={trips.length === 0} actions={actions} onMade={(id) => go(tripHash(id))} />
  } else if (page === 'transfer') {
    content = <TripTransferPage data={data} today={today} actions={actions} message={api.message} geminiKey={props.geminiKey} fetchFn={props.fetchFn} />
  } else if (page === 'settings') {
    content = (
      <>
        <TripSettingsView storeLabel={store.label} canUseFolder={props.canUseFolder} onUseBrowser={props.onUseBrowser}
          onUseFolder={props.onUseFolder} onUseDrive={props.onUseDrive} hasGeminiKey={props.geminiKey !== ''} onGeminiKey={props.onGeminiKey} />
        <SharePanel appName="Trip planner" share={api.share} syncedAt={api.syncedAt} onSyncNow={api.syncNow} />
      </>
    )
  } else if (page === 'changes') {
    content = <ChangesPage app={SHARE_TRIPS} share={api.share} />
  } else if (page === 'accept') {
    content = <AcceptShareView appName="Trip planner" share={api.share} fileId={route.params.file ?? ''} from={route.params.from ?? ''}
      onAccepted={() => { api.syncNow(); go('#/trip/settings') }} />
  } else if (page === 'guide') {
    content = <TripGuideView />
  } else if (page === 'how-it-works') {
    content = <TripHowItWorksView />
  }

  return (
    <ShareProvider app="trip" share={api.share}>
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
          {api.loaded && page === 'trip' && <p role="status" className="trip-said">{last.said}</p>}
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
            onDelete={() => { if (booking !== null && actions.deleteBooking(booking.id)) { setSaid('Deleted: ' + booking.title + '.'); back() } }} 
            onClose={back} 
            inert={drawer.open}
          />
        )}
      </div>
    </div>
    </ShareProvider>
  )
}
