import { useCallback, useEffect, useRef, useState } from 'react'
import type { TextStore } from '../shared/storage.ts'
import type { SaveState } from '../shared/TopBar.tsx'
import { todayString } from '../shared/dates.ts'
import { systemClock, useSavedData, type Saving } from '../shared/useSavedData.ts'
import { MenuError, emptyMenu } from './types.ts'
import type { DateString, MenuData } from './types.ts'
import { exportJson, mergeData, parseJson } from './transfer.ts'
import { DATA_FILE, loadData, mergeOthers, saveData } from './persist.ts'

export { systemClock }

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

const SAVING: Saving<MenuData> = {
  file: DATA_FILE, parse: parseJson, serialise: exportJson,
  empty: emptyMenu, load: loadData, save: saveData, merge: mergeData, errorType: MenuError, loadFailed: LOAD_FAILED,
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

/** Menu planner's data, loaded from `store` and saved after every change, with other people's shared copies merged in. */
export function useMenu(store: TextStore, clock: () => Date = systemClock, others?: () => Promise<string[]>, watch?: Watch): MenuApi {
  const [syncedAt, setSyncedAt] = useState<Date | null>(null)
  // Kept in refs, so a new function from the caller on each render does not restart loading or watching.
  const othersRef = useRef(others)
  const clockRef = useRef(clock)
  const mergeInRef = useRef(() => {})
  const { data, loaded, message, saveState, run, clearMessage, save, current, take, whenSaved } =
    useSavedData(store, SAVING, clock, () => mergeInRef.current())
  const sharing = others !== undefined

  const mergeIn = useCallback(() => {
    const read = othersRef.current
    if (read === undefined) return
    read().then(
      (texts) => {
        const next = mergeOthers(current(), texts)
        if (exportJson(next) !== exportJson(current())) {
          take(next)
          save()
        }
        setSyncedAt(clockRef.current())
      },
      () => undefined,
    )
  }, [current, take, save])

  useEffect(() => {
    othersRef.current = others
    clockRef.current = clock
    mergeInRef.current = mergeIn
  })

  useEffect(() => {
    if (!sharing) return
    const start = watch ?? onScreenEveryMinute(document, window)
    return start(mergeIn)
  }, [sharing, watch, mergeIn])

  const syncNow = useCallback(() => {
    save()
    void whenSaved().then(mergeIn)
  }, [save, whenSaved, mergeIn])

  return { data, loaded, today: todayString(clock()), message, saveState, run, clearMessage, syncedAt, syncNow }
}
