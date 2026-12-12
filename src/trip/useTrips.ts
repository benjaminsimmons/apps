import { useState, useEffect, useRef, useCallback } from 'react'
import type { TextStore } from '../shared/storage.ts'
import type { SaveState } from '../shared/TopBar.tsx'
import type { DateString, TripData } from './types.ts'
import { loadData, saveData } from './persist.ts'
import { emptyTrips, TripError } from './types.ts'
import { todayString } from '../shared/dates.ts'
import { mergeData } from './transfer.ts'

export type Change = (data: TripData, now: Date) => TripData

export interface TripsApi {
  data: TripData
  loaded: boolean
  today: DateString
  message: string
  saveState: SaveState
  /** With `replaceUnreadable` true, this change's save may replace a trips file that could not be read (restore uses it). */
  run(change: Change, replaceUnreadable?: boolean): boolean
  clearMessage(): void
}

export const LOAD_FAILED = 'Your saved trips could not be read. Restore a backup from Import and export.'

export function systemClock(): Date {
  return new Date()
}

export function useTrips(store: TextStore, clock: () => Date = systemClock): TripsApi {
  const [data, setData] = useState<TripData>(() => emptyTrips())
  const [loaded, setLoaded] = useState(false)
  const [message, setMessage] = useState('')
  const [saveState, setSaveState] = useState<SaveState>('saved')
  const latest = useRef<TripData>(data)
  const hasLoaded = useRef(false)
  const queue = useRef<Promise<void>>(Promise.resolve())

  const save = useCallback((replaceUnreadable = false) => {
    setSaveState('saving')
    queue.current = queue.current
      .then(() => saveData(store, latest.current, replaceUnreadable))
      .then(() => setSaveState('saved'), () => setSaveState('failed'))
  }, [store])

  useEffect(() => {
    let cancelled = false
    loadData(store).then(
      (stored) => {
        if (cancelled) return
        const first = !hasLoaded.current
        hasLoaded.current = true
        const next = first ? stored : mergeData(latest.current, stored)
        latest.current = next
        setData(next)
        setLoaded(true)
        if (!first) save()
      },
      () => {
        if (cancelled) return
        hasLoaded.current = true
        setLoaded(true)
        setMessage(LOAD_FAILED)
      },
    )
    return () => { cancelled = true }
  }, [store, save])

  const run = useCallback((change: Change, replaceUnreadable = false): boolean => {
    let next: TripData
    try {
      next = change(latest.current, clock())
    } catch (e) {
      if (e instanceof TripError) { setMessage(e.message); return false }
      throw e
    }
    latest.current = next
    setData(next)
    setMessage('')
    save(replaceUnreadable)
    return true
  }, [clock, save])

  const clearMessage = useCallback(() => setMessage(''), [])
  
  return { 
    data, 
    loaded, 
    today: todayString(clock()), 
    message, 
    saveState, 
    run, 
    clearMessage 
  }
}
