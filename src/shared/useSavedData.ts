import { useCallback, useEffect, useRef, useState } from 'react'
import type { TextStore } from './storage.ts'
import type { SaveState } from './TopBar.tsx'
import { startSync, type SyncEngine } from './syncEngine.ts'
import { clearSyncStatus, setSyncStatus, setUnkept } from './syncStatus.ts'

/** How one app's data is read, saved and merged. Make it once, outside the component. */
export interface Saving<D> {
  /** The app's file, for example `menu.json`, and how its text is read and written. */
  file: string
  parse(text: string): D
  serialise(data: D): string
  empty(now: Date): D
  load(store: TextStore, now: Date): Promise<D>
  save(store: TextStore, data: D, replaceUnreadable: boolean): Promise<unknown>
  /** Both sets of data together, the newest change to each record winning. */
  merge(mine: D, stored: D): D
  /** The app's own error, whose message is for the person. Any other error is thrown on. */
  errorType: new (message: string) => Error
  loadFailed: string
}

export interface SavedData<D> {
  data: D
  loaded: boolean
  message: string
  saveState: SaveState
  /** Makes one change and saves it. With `replaceUnreadable` true, the save may replace a file that could not be read. */
  run(change: (data: D, now: Date) => D, replaceUnreadable?: boolean): boolean
  clearMessage(): void
  /** Saves the newest data, after any save in progress. */
  save(): void
  /** The newest data, for code that runs later than the page was drawn. */
  current(): D
  /** Shows `next` as the newest data, without saving it. */
  take(next: D): void
  /** True once the file has been read, or could not be. */
  hasLoaded(): boolean
  /** True while a save is asked for and not finished. */
  isSaving(): boolean
  /** Ends when the saves asked for so far have finished, whether or not they worked. */
  whenSaved(): Promise<void>
  /** Syncs with the chosen place now and gives a short note on how it went; null when the store has no copy on this device. */
  syncNow(): Promise<string> | null
}

export function systemClock(): Date {
  return new Date()
}

/**
 * Loads an app's data from `store` and saves every change, one save at a time. `afterLoad` runs each time the file has been read.
 * A store with a copy on this device opens from that copy and keeps every change there first; the sync engine does the rest.
 */
export function useSavedData<D>(store: TextStore, saving: Saving<D>, clock: () => Date, afterLoad?: (save: () => void) => void): SavedData<D> {
  const [data, setData] = useState<D>(() => saving.empty(clock()))
  const [loaded, setLoaded] = useState(false)
  const [message, setMessage] = useState('')
  const [saveState, setSaveState] = useState<SaveState>('saved')
  const latest = useRef<D>(data)
  const read = useRef(false)
  // True when a change was made before the file was first read, so the load merges it in rather than replacing it.
  const changedEarly = useRef(false)
  const queue = useRef<Promise<void>>(Promise.resolve())
  const waiting = useRef(0)
  const engine = useRef<SyncEngine | null>(null)
  // Kept in refs, so a new function from the caller on each render does not load the file again.
  const clockRef = useRef(clock)
  const afterLoadRef = useRef(afterLoad)
  useEffect(() => {
    clockRef.current = clock
    afterLoadRef.current = afterLoad
  })

  const take = useCallback((next: D) => {
    latest.current = next
    setData(next)
  }, [])

  const saveNewest = useCallback((replaceUnreadable: boolean) => {
    if (engine.current !== null) { engine.current.changed(replaceUnreadable); return }
    setSaveState('saving')
    waiting.current += 1
    queue.current = queue.current
      .then(() => saving.save(store, latest.current, replaceUnreadable))
      .then(() => setSaveState('saved'), () => setSaveState('failed'))
      .finally(() => { waiting.current -= 1 })
  }, [store, saving])
  const save = useCallback(() => saveNewest(false), [saveNewest])

  useEffect(() => {
    if (store.device !== undefined) {
      const started = startSync<D>({
        store, device: store.device, saving, clock: () => clockRef.current(), current: () => latest.current, take,
        start: read.current ? 'moved' : changedEarly.current ? 'changed' : 'empty',
        online: () => navigator.onLine,
        onState: (s) => {
          setSaveState(!s.waiting ? 'saved' : s.unsafe ? 'failed' : s.syncing || s.keeping ? 'saving' : 'waiting')
          setSyncStatus({ place: store.kind === 'folder' ? 'your folder' : store.label, waiting: s.waiting, syncing: s.syncing, problem: s.problem, sync: () => started.sync() })
        },
        onLoaded: () => { read.current = true; changedEarly.current = false; setLoaded(true) },
        onRead: () => afterLoadRef.current?.(save),
        onMessage: setMessage,
      })
      engine.current = started
      // The last change is on the page only until this device has kept it.
      const leaving = (event: BeforeUnloadEvent) => { if (started.unkept()) event.preventDefault() }
      window.addEventListener('beforeunload', leaving)
      setUnkept(() => started.unkept())
      return () => {
        window.removeEventListener('beforeunload', leaving)
        setUnkept(null)
        started.stop()
        engine.current = null
        clearSyncStatus()
      }
    }
    let cancelled = false
    saving.load(store, clockRef.current()).then(
      (stored) => {
        if (cancelled) return
        const first = !read.current
        const early = changedEarly.current
        read.current = true
        changedEarly.current = false
        // After a change of store, what is on the page goes with it: merged with what is there, then saved.
        // A change made before the file was first read is merged in after the file's own records, so a new list comes last.
        take(!first ? saving.merge(latest.current, stored) : early ? saving.merge(stored, latest.current) : stored)
        setLoaded(true)
        if (!first || early) save()
        afterLoadRef.current?.(save)
      },
      () => {
        if (cancelled) return
        read.current = true
        setLoaded(true)
        setMessage(saving.loadFailed)
      },
    )
    return () => { cancelled = true }
  }, [store, saving, save, take])

  const run = useCallback((change: (data: D, now: Date) => D, replaceUnreadable = false): boolean => {
    let next: D
    try {
      next = change(latest.current, clock())
    } catch (e) {
      if (e instanceof saving.errorType) { setMessage(e.message); return false }
      throw e
    }
    if (!read.current) changedEarly.current = true
    take(next)
    setMessage('')
    saveNewest(replaceUnreadable)
    return true
  }, [clock, saving, saveNewest, take])

  const clearMessage = useCallback(() => setMessage(''), [])
  const current = useCallback(() => latest.current, [])
  const hasLoaded = useCallback(() => read.current, [])
  const isSaving = useCallback(() => waiting.current > 0, [])
  const whenSaved = useCallback(() => engine.current?.settled() ?? queue.current, [])
  const syncNow = useCallback(() => engine.current?.sync() ?? null, [])
  return { data, loaded, message, saveState, run, clearMessage, save, current, take, hasLoaded, isSaving, whenSaved, syncNow }
}
