import { useState, useEffect, useRef, useCallback } from 'react'
import type { TextStore } from '../shared/storage.ts'
import type { DateString, PlannerData } from './types.ts'
import { emptyData, PlannerError } from './lists.ts'
import { todayString } from './dates.ts'
import { loadData, saveData } from './persist.ts'
import { mergeData } from './transfer.ts'

export type SaveState = 'saved' | 'saving' | 'failed'
export type Change = (data: PlannerData, now: Date) => PlannerData

export interface PlannerApi {
  data: PlannerData
  loaded: boolean
  today: DateString
  message: string
  saveState: SaveState
  run(change: Change, replaceUnreadable?: boolean): boolean
  clearMessage(): void
}

export const LOAD_FAILED = 'Your saved tasks could not be read. Restore a backup from Import and export.'

export function systemClock(): Date {
  return new Date()
}

export function usePlanner(store: TextStore, clock: () => Date = systemClock): PlannerApi {
  const [data, setData] = useState<PlannerData>(() => emptyData(clock()))
  const [loaded, setLoaded] = useState(false)
  const [message, setMessage] = useState('')
  const [saveState, setSaveState] = useState<SaveState>('saved')
  const latest = useRef<PlannerData>(data)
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

  const run = useCallback((change: Change, replaceUnreadable = false): boolean => {
    let next: PlannerData
    try {
      next = change(latest.current, clock())
    } catch (e: unknown) {
      if (e instanceof PlannerError) { 
        setMessage(e.message); 
        return false 
      }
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
