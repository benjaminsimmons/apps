import { useEffect } from 'react'
import type { TextStore } from './shared/storage.ts'
import { systemClock, type Saving } from './shared/useSavedData.ts'
import { sendWaiting } from './shared/sendWaiting.ts'
import { SYNC_MS } from './shared/syncEngine.ts'
import { PLANNER_SAVING } from './planner/usePlanner.ts'
import { TRIP_SAVING } from './trip/useTrips.ts'
import { MENU_SAVING } from './menu/useMenu.ts'
import { EXERCISE_SAVING } from './exercise/useExercise.ts'
import { RETIREMENT_SAVING } from './retirement/useRetirement.ts'

const sender = <D,>(saving: Saving<D>) => (store: TextStore): Promise<void> => sendWaiting(store, saving, systemClock)
const SENDERS = { planner: sender(PLANNER_SAVING), trip: sender(TRIP_SAVING), menu: sender(MENU_SAVING), exercise: sender(EXERCISE_SAVING), retirement: sender(RETIREMENT_SAVING) }

/** Sends the changes waiting in every app but the open one, which sends its own: on opening, when the internet returns, and once a minute on screen. */
export function useSendWaiting(store: TextStore, open: string): void {
  // App Builder and Planner share a file.
  const own = open === 'builder' ? 'planner' : open
  useEffect(() => {
    // A folder's copies do not say which folder they came from, so each app sends its own when it is opened.
    if (store.device === undefined || store.kind === 'folder') return
    let stopped = false
    let busy = false
    const send = async () => {
      if (busy || document.visibilityState === 'hidden') return
      busy = true
      for (const [app, waiting] of Object.entries(SENDERS)) {
        // One that cannot be sent stays on this device, and is tried again.
        if (!stopped && app !== own) await waiting(store).catch(() => undefined)
      }
      busy = false
    }
    const now = () => { void send() }
    now()
    window.addEventListener('online', now)
    document.addEventListener('visibilitychange', now)
    const timer = window.setInterval(now, SYNC_MS)
    return () => {
      stopped = true
      window.removeEventListener('online', now)
      document.removeEventListener('visibilitychange', now)
      window.clearInterval(timer)
    }
  }, [store, own])
}
