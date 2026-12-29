/** Moves finished work orders' documents to their own file while Planner is open
 * ("Planner: keep finished work orders' documents outside the main Planner file"). */
import { useEffect, useRef } from 'react'
import type { TextStore } from '../shared/storage.ts'
import type { PlannerData } from './types.ts'
import type { Change } from './usePlanner.ts'
import { keepFinished, moveDocuments } from './finishedWork.ts'

/** The first pass waits for the page to settle; the next, which empties what the first copied, comes a minute later. */
export const FIRST_PASS_MS = 5_000
export const NEXT_PASS_MS = 60_000

/** Nothing is moved while tasks are kept in this browser only: it would save no room there. */
export function useFinishedWork(store: TextStore, loaded: boolean, data: PlannerData, message: string, run: (change: Change) => boolean): void {
  const latest = useRef({ data, message, run })
  useEffect(() => { latest.current = { data, message, run } })
  useEffect(() => {
    if (!loaded || store.kind === 'browser') return
    let stopped = false
    let busy = false
    const pass = () => {
      // Any change clears the message on screen, so a pass waits until the person has closed it.
      if (busy || latest.current.message !== '' || document.visibilityState === 'hidden') return
      busy = true
      // A pass that fails, with no internet for example, changes nothing and is tried again.
      keepFinished(store, latest.current.data, new Date()).then((kept) => {
        if (stopped || latest.current.message !== '' || moveDocuments(latest.current.data, kept, new Date()) === latest.current.data) return
        latest.current.run((now, at) => moveDocuments(now, kept, at))
      }).catch(() => undefined).finally(() => { busy = false })
    }
    const first = window.setTimeout(pass, FIRST_PASS_MS)
    const timer = window.setInterval(pass, NEXT_PASS_MS)
    return () => { stopped = true; window.clearTimeout(first); window.clearInterval(timer) }
  }, [store, loaded])
}
