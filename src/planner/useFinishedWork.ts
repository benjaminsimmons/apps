/** Moves finished work orders' documents to files of their own while Planner is open
 * ("Planner: keep finished work orders' documents outside the main Planner file"). */
import { useEffect, useRef } from 'react'
import type { TextStore } from '../shared/storage.ts'
import type { PlannerData } from './types.ts'
import type { Change } from './usePlanner.ts'
import { carryFinished, keepFinished, moveDocuments, nothingTried, reopenedToFill } from './finishedWork.ts'

/** The first pass waits for the page to settle; the next, which empties what the first copied, comes a minute later. */
export const FIRST_PASS_MS = 5_000
export const NEXT_PASS_MS = 60_000

export function useFinishedWork(store: TextStore, loaded: boolean, data: PlannerData, message: string, run: (change: Change) => boolean): void {
  const latest = useRef({ data, message, run })
  useEffect(() => { latest.current = { data, message, run } })
  /** The place Planner saved in last, and the one before it while files are still to be copied from it. */
  const place = useRef<{ now: TextStore; before: TextStore | null }>({ now: store, before: null })
  const passNow = useRef<() => void>(() => undefined)
  useEffect(() => {
    if (place.current.now !== store) place.current = { now: store, before: place.current.now }
    if (!loaded) return
    let stopped = false
    let busy = false
    const tried = nothingTried()
    const work = async () => {
      // Google Drive: the account must be known first, so one account's documents never go to another's Drive.
      await store.owner?.()
      const { before } = place.current
      if (before !== null && !stopped && await carryFinished(before, store, latest.current.data) && place.current.before === before) place.current.before = null
      if (stopped) return
      const kept = await keepFinished(store, latest.current.data, new Date(), tried, store.kind !== 'browser')
      if (stopped || latest.current.message !== '' || moveDocuments(latest.current.data, kept, new Date()) === latest.current.data) return
      latest.current.run((now, at) => moveDocuments(now, kept, at))
    }
    const pass = () => {
      // Any change clears the message on screen, so a pass waits until the person has closed it.
      if (busy || latest.current.message !== '' || document.visibilityState === 'hidden') return
      busy = true
      // A pass that fails, with no internet for example, changes nothing and is tried again.
      work().catch(() => undefined).finally(() => { busy = false })
    }
    passNow.current = pass
    const first = window.setTimeout(pass, FIRST_PASS_MS)
    const timer = window.setInterval(pass, NEXT_PASS_MS)
    return () => { stopped = true; passNow.current = () => undefined; window.clearTimeout(first); window.clearInterval(timer) }
  }, [store, loaded])
  // A finished task opened again gets its text back at once, so the agents have it.
  const reopened = reopenedToFill(data).length
  useEffect(() => { if (loaded && reopened > 0) passNow.current() }, [loaded, reopened])
}
