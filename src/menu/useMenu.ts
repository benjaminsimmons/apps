import { useCallback, useEffect, useRef, useState } from 'react'
import type { TextStore } from '../shared/storage.ts'
import type { SaveState } from '../shared/TopBar.tsx'
import { todayString } from '../shared/dates.ts'
import { MenuError, emptyMenu } from './types.ts'
import type { DateString, MenuData } from './types.ts'
import { exportJson, mergeData } from './transfer.ts'
import { loadData, mergeOthers, saveData } from './persist.ts'

export function systemClock(): Date {
  return new Date()
}

/** Calls `check` once a minute while the page is on screen, and when it comes back on screen; returns a stop function. */
export type Watch = (check: () => void) => () => void

export function onScreenEveryMinute(doc: Document, win: Window): Watch {
  return (check) => {
    const timer = win.setInterval(() => { if (doc.visibilityState === 'visible') check() }, 60000)
    const shown = () => { if (doc.visibilityState === 'visible') check() }
    doc.addEventListener('visibilitychange', shown)
    return () => {
      win.clearInterval(timer)
      doc.removeEventListener('visibilitychange', shown)
    }
  }
}

export function useMenu(store: TextStore, clock: () => Date = systemClock, others?: () => Promise<string[]>, watch?: Watch): MenuApi {
  const [data, setData] = useState<MenuData>(() => emptyMenu())
  const [loaded, setLoaded] = useState(false)
  const [message, setMessage] = useState('')
  const [saveState, setSaveState] = useState<SaveState>('saved')
  const [syncedAt, setSyncedAt] = useState<Date | null>(null)
  const latest = useRef<MenuData>(data)
  const hasLoaded = useRef(false)
  const queue = useRef<Promise<void>>(Promise.resolve())
  // Kept in refs, so a new function from the caller on each render does not restart loading or watching.
  const othersRef = useRef(others)
  const clockRef = useRef(clock)
  useEffect(() => {
    othersRef.current = others
    clockRef.current = clock
  })
  const sharing = others !== undefined

  const save = useCallback((replaceUnreadable = false) => {
    setSaveState('saving')
    queue.current = queue.current
      .then(() => saveData(store, latest.current, replaceUnreadable))
      .then(() => setSaveState('saved'), () => setSaveState('failed'))
  }, [store])

  const mergeIn = useCallback(() => {
    const read = othersRef.current
    if (read === undefined) return
    read().then(
      (texts) => {
        const next = mergeOthers(latest.current, texts)
        if (exportJson(next) !== exportJson(latest.current)) {
          latest.current = next
          setData(next)
          save()
        }
        setSyncedAt(clockRef.current())
      },
      () => undefined,
    )
  }, [save])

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
        mergeIn()
      },
      () => {
        if (cancelled) return
        hasLoaded.current = true
        setLoaded(true)
        setMessage(LOAD_FAILED)
      },
    )
    return () => { cancelled = true }
  }, [store, save, mergeIn])

  useEffect(() => {
    if (!sharing) return
    const start = watch ?? onScreenEveryMinute(document, window)
    return start(mergeIn)
  }, [sharing, watch, mergeIn])

  const run = useCallback((change: Change, replaceUnreadable = false): boolean => {
    let next: MenuData
    try {
      next = change(latest.current, clock())
    } catch (e) {
      if (e instanceof MenuError) { setMessage(e.message); return false }
      throw e
    }
    latest.current = next
    setData(next)
    setMessage('')
    save(replaceUnreadable)
    return true
  }, [clock, save])

  const syncNow = useCallback(() => {
    save()
    queue.current = queue.current.then(() => mergeIn())
  }, [save, mergeIn])

  const clearMessage = useCallback(() => setMessage(''), [])
  return { data, loaded, today: todayString(clock()), message, saveState, run, clearMessage, syncedAt, syncNow }
}
export type Change = (data: MenuData, now: Date) => MenuData

export interface MenuApi {
  data: MenuData
  loaded: boolean
  today: DateString
  message: string
  saveState: SaveState
  /** With `replaceUnreadable` true, this change's save may replace a menu file that could not be read (restore uses it). */
  run(change: Change, replaceUnreadable?: boolean): boolean
  clearMessage(): void
  /** When the other people's copies were last merged in; null before the first time, and always without `others`. */
  syncedAt: Date | null
  /** Saves what is waiting, then merges the other people's copies in straight away. */
  syncNow(): void
}

export const LOAD_FAILED = 'Your saved meals could not be read. Restore a backup from Import and export.'
