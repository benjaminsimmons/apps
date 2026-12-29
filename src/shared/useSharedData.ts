/** An app's saved data, with what other people share through Google Drive brought in. */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Shareable } from './shareParts.ts'
import type { SharingApi } from './sharing.ts'
import type { TextStore } from './storage.ts'
import { useSavedData, type SavedData, type Saving } from './useSavedData.ts'
import { useSharing, type ShareState } from './useSharing.ts'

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

export interface SharedData<D> extends Omit<SavedData<D>, 'syncNow'> {
  /** When the other people's changes were last brought in; null before the first time, and always without sharing. */
  syncedAt: Date | null
  /** Saves what is waiting, then brings the other people's changes in straight away. */
  syncNow(): void
  /** Sharing with other people; null when the app is not saved in Google Drive. */
  share: ShareState | null
  /** As `syncNow` of `useSavedData`, for the app's own file only. */
  syncFile(): Promise<string> | null
}

/** As `useSavedData`; `sharing` is null or left out when nothing can be shared. `app` says how the data is split, and is made once, outside the component. `afterLoad` runs each time the file has been read. */
export function useSharedData<D>(store: TextStore, saving: Saving<D>, app: Shareable<D>, clock: () => Date, sharing?: SharingApi | null, watch?: Watch, afterLoad?: (save: () => void) => void): SharedData<D> {
  const [syncedAt, setSyncedAt] = useState<Date | null>(null)
  // Kept in refs, so a new function from the caller on each render does not restart loading or watching.
  const clockRef = useRef(clock)
  const bringInRef = useRef(() => {})
  /** Where the app's own file was last read from. */
  const readFrom = useRef<TextStore | null>(null)
  const saved = useSavedData(store, saving, clock, (saveIt) => { readFrom.current = store; afterLoad?.(saveIt); bringInRef.current() })
  const ready = useCallback(() => readFrom.current === store, [store])
  const { save, whenSaved } = saved
  const api = sharing ?? null
  const shared = useMemo(() => ({ app, saving }), [app, saving])
  const { state, check } = useSharing(api, shared, { ...saved, ready }, clock)

  const bringIn = useCallback(() => {
    if (api !== null) check().then(() => setSyncedAt(clockRef.current()), () => undefined)
  }, [api, check])

  useEffect(() => {
    clockRef.current = clock
    bringInRef.current = bringIn
  })

  useEffect(() => {
    if (api === null) return
    const start = watch ?? onScreenEveryMinute(document, window)
    return start(bringIn)
  }, [api, watch, bringIn])

  const syncNow = useCallback(() => {
    save()
    void whenSaved().then(bringIn)
  }, [save, whenSaved, bringIn])

  return { ...saved, syncedAt, syncNow, share: state, syncFile: saved.syncNow }
}
