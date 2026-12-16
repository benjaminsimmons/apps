import { useState, useEffect, useRef, useCallback } from 'react'
import type { TextStore } from '../shared/storage.ts'
import type { SaveState } from '../shared/TopBar.tsx'
import type { DateString, PlannerData } from './types.ts'
import { emptyData, PlannerError } from './lists.ts'
import { loadData, saveData } from './persist.ts'
import { mergeData, exportJson } from './transfer.ts'
import { todayString } from '../shared/dates.ts'

export type Change = (data: PlannerData, now: Date) => PlannerData

export interface PlannerApi {
  data: PlannerData
  loaded: boolean
  today: DateString
  message: string
  saveState: SaveState
  run(change: Change, replaceUnreadable?: boolean): boolean
  clearMessage(): void
  /** Reads the file again now, after any save in progress, and says what happened. */
  refresh(): Promise<string>
}

/** How often the file is read again while the page is open: once a minute. */
export const REFRESH_MS = 60_000
export const LOAD_FAILED = 'Your saved tasks could not be read. Restore a backup from Import and export.'

export function systemClock(): Date {
  return new Date()
}

export function usePlanner(store: TextStore, clock: () => Date = systemClock): PlannerApi {
  const [data, setData] = useState<PlannerData>(() => emptyData(clock()))
  const [loaded, setLoaded] = useState(false)
  const [message, setMessage] = useState('')
  const [saveState, setSaveState] = useState<SaveState>('saved')
  const latest = useRef<PlannerData>(data)   // the current data, read only inside callbacks
  const hasLoaded = useRef(false)             // read and written only inside callbacks

  const queue = useRef<Promise<void>>(Promise.resolve())   // the save in progress, if any
  const saving = useRef(0)                                  // saves asked for and not yet finished

  const save = useCallback((replaceUnreadable = false) => {
    setSaveState('saving')
    saving.current += 1
    queue.current = queue.current
      .then(() => saveData(store, latest.current, replaceUnreadable))
      .then(() => setSaveState('saved'), () => setSaveState('failed'))
      .finally(() => { saving.current -= 1 })
  }, [store])

  useEffect(() => {
    let cancelled = false
    loadData(store, clock()).then(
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
  }, [store, clock, save])

  useEffect(() => {
    const refresh = () => {
      if (!hasLoaded.current || saving.current > 0 || document.visibilityState === 'hidden') return
      loadData(store, clock()).then((stored) => {
        if (saving.current > 0) return
        const next = mergeData(latest.current, stored)
        if (exportJson(next) === exportJson(latest.current)) return
        latest.current = next
        setData(next)
      }, () => undefined)
    }
    const onVisible = () => { if (document.visibilityState === 'visible') refresh() }
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', onVisible)
    const timer = window.setInterval(refresh, REFRESH_MS)
    return () => {
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', onVisible)
      window.clearInterval(timer)
    }
  }, [store, clock])

  const run = useCallback((change: Change, replaceUnreadable = false): boolean => {
    let next: PlannerData
    try {
      next = change(latest.current, clock())
    } catch (e) {
      if (e instanceof PlannerError) { setMessage(e.message); return false }
      throw e
    }
    latest.current = next
    setData(next)
    setMessage('')
    save(replaceUnreadable)
    return true
  }, [clock, save])

  const refresh = useCallback((): Promise<string> =>
    queue.current
      .then(() => loadData(store, clock()))
      .then((stored) => {
        const next = mergeData(latest.current, stored)
        if (exportJson(next) === exportJson(latest.current)) return 'Up to date'
        latest.current = next
        setData(next)
        return 'Updated'
      }, () => 'Could not read the file'), [store, clock])

  const clearMessage = useCallback(() => setMessage(''), [])
  return { data, loaded, today: todayString(clock()), message, saveState, run, clearMessage, refresh }
}
