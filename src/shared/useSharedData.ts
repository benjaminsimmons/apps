/** An app's saved data, with other people's shared copies of its file merged in
 * ("Apps: share an app with another person through Google Drive, merged automatically"). */
import { useCallback, useEffect, useRef, useState } from 'react'
import type { TextStore } from './storage.ts'
import { useSavedData, type SavedData, type Saving } from './useSavedData.ts'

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
  /** When the other people's copies were last merged in; null before the first time, and always without `others`. */
  syncedAt: Date | null
  /** Saves what is waiting, then merges the other people's copies in straight away. */
  syncNow(): void
}

/** `data` with each copy that can be read merged in. */
function withCopies<D>({ parse, merge }: Saving<D>, data: D, texts: string[]): D {
  return texts.reduce((merged, text) => {
    let theirs: D
    try { theirs = parse(text) } catch { return merged }
    return merge(merged, theirs)
  }, data)
}

/** As `useSavedData`; `others` reads the other people's copies, and is left out when nothing is shared through Drive. */
export function useSharedData<D>(store: TextStore, saving: Saving<D>, clock: () => Date, others?: () => Promise<string[]>, watch?: Watch): SharedData<D> {
  const [syncedAt, setSyncedAt] = useState<Date | null>(null)
  // Kept in refs, so a new function from the caller on each render does not restart loading or watching.
  const othersRef = useRef(others)
  const clockRef = useRef(clock)
  const mergeInRef = useRef(() => {})
  const saved = useSavedData(store, saving, clock, () => mergeInRef.current())
  const { save, current, take, whenSaved } = saved
  const sharing = others !== undefined

  const mergeIn = useCallback(() => {
    const read = othersRef.current
    if (read === undefined) return
    read().then(
      (texts) => {
        const next = withCopies(saving, current(), texts)
        if (saving.serialise(next) !== saving.serialise(current())) {
          take(next)
          save()
        }
        setSyncedAt(clockRef.current())
      },
      () => undefined,
    )
  }, [saving, current, take, save])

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

  return { ...saved, syncedAt, syncNow }
}
