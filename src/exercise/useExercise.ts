import { useCallback, useEffect, useRef, useState } from 'react'
import type { TextStore } from '../shared/storage.ts'
import type { SaveState } from '../shared/TopBar.tsx'
import { todayString } from '../shared/dates.ts'
import { ExerciseError, emptyExerciseData } from './types.ts'
import type { DateString, ExerciseData } from './types.ts'
import { mergeData } from './transfer.ts'
import { loadData, saveData } from './persist.ts'

export type Change = (data: ExerciseData, now: Date) => ExerciseData

export interface ExerciseApi {
  data: ExerciseData
  loaded: boolean
  today: DateString
  message: string
  saveState: SaveState
  /** With `replaceUnreadable` true, this change's save may replace an exercise file that could not be read (restore uses it). */
  run(change: Change, replaceUnreadable?: boolean): boolean
  clearMessage(): void
}

export const LOAD_FAILED = 'Your saved exercise plans could not be read. Restore a backup from Import and export.'

export function systemClock(): Date {
  return new Date()
}

export function useExercise(store: TextStore, clock: () => Date = systemClock): ExerciseApi {
  const [data, setData] = useState<ExerciseData>(() => emptyExerciseData())
  const [loaded, setLoaded] = useState(false)
  const [message, setMessage] = useState('')
  const [saveState, setSaveState] = useState<SaveState>('saved')
  const latest = useRef<ExerciseData>(data)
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
    let next: ExerciseData
    try {
      next = change(latest.current, clock())
    } catch (e) {
      if (e instanceof ExerciseError) { setMessage(e.message); return false }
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
