import { useCallback, useEffect, useRef, useState } from 'react'
import type { TextStore } from '../shared/storage.ts'
import { todayString } from '../planner/dates.ts'
import { MenuError, emptyMenu } from './types.ts'
import type { DateString, MenuData } from './types.ts'
import { mergeData } from './transfer.ts'
import { loadData, saveData } from './persist.ts'

export function systemClock(): Date {
  return new Date()
}

export const LOAD_FAILED = 'Your saved meals could not be read. Restore a backup from Import and export.'

export type SaveState = 'saved' | 'saving' | 'failed'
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
}

export function useMenu(store: TextStore, clock: () => Date = systemClock): MenuApi {
  const [data, setData] = useState<MenuData>(() => emptyMenu())
  const [loaded, setLoaded] = useState(false)
  const [message, setMessage] = useState('')
  const [saveState, setSaveState] = useState<SaveState>('saved')
  const latest = useRef<MenuData>(data)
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

  const clearMessage = useCallback(() => setMessage(''), [])
  return { data, loaded, today: todayString(clock()), message, saveState, run, clearMessage }
}
