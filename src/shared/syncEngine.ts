import type { TextStore } from './storage.ts'
import type { DeviceCopy, KeptCopy } from './deviceCopy.ts'
import type { Saving } from './useSavedData.ts'
import type { SyncProblem } from './syncStatus.ts'
import { EDITION } from './edition.ts'
import { inTurn } from './turns.ts'

export interface SyncState {
  waiting: boolean
  syncing: boolean
  problem: SyncProblem
  /** True when this device could not keep the last change, so it is only on the page. */
  unsafe: boolean
  /** True until this device has the last change; only after that is it said to be waiting. */
  keeping: boolean
}

export interface SyncParts<D> {
  store: TextStore
  device: DeviceCopy
  saving: Saving<D>
  clock: () => Date
  /** The page's newest data, and showing other data in its place. */
  current: () => D
  take: (next: D) => void
  /** What the page holds as the engine starts: nothing yet, a change made before anything was read, or data from another place. */
  start: 'empty' | 'changed' | 'moved'
  online: () => boolean
  onState: (state: SyncState) => void
  /** Called once, when there is something to show or nothing could be read. */
  onLoaded: () => void
  /** Called each time the chosen place has been read. */
  onRead: () => void
  onMessage: (message: string) => void
}

export interface SyncEngine {
  /** Keeps the page's newest data on this device, then syncs it. */
  changed(replaceUnreadable: boolean): void
  /** Reads the chosen place, merges it in, and sends what is waiting. Gives a short note on how it went. */
  sync(): Promise<string>
  /** Ends when what has been asked for so far has finished. */
  settled(): Promise<void>
  /** True while a change is on the page only, not yet kept on this device. */
  unkept(): boolean
  stop(): void
}

export const NO_COPY_OFFLINE = 'There is no internet connection, and this device has no copy of your data yet. Connect to the internet once to get it.'
export const NOTE_OFFLINE = 'No internet. Saved on this device'
export const NOTE_UNREACHABLE = 'Could not sync. Saved on this device'

/** The name of this device's copy of `file` for one account; `file` itself then only says whose was last used. */
export const copyName = (file: string, owner: string): string => (owner === '' ? file : file + ' of ' + owner)

/** Files a closed engine is still sending: opening the app again waits for them, so an older save never lands last. */
const leaving = new Map<string, Promise<void>>()
/** A save that has stalled is not waited for longer than this. */
const LEAVING_MS = 10_000

/**
 * Keeps one app's data on this device first and in step with the place the person chose. Every change is kept on the
 * device before it is sent, so nothing is lost with no internet, a sign-in that has run out, or a closed page.
 */
export function startSync<D>(parts: SyncParts<D>): SyncEngine {
  const { store, device, saving, take } = parts
  const { file, parse, serialise, merge } = saving
  const state: SyncState = { waiting: parts.start !== 'empty', syncing: false, problem: '', unsafe: false, keeping: false }
  const place = store.kind + ' ' + file
  const before = leaving.get(place)   // read now: later it could be this engine's own
  let stopped = false
  let loaded = parts.start === 'moved'
  let changes = state.waiting ? 1 : 0
  let kept = 0          // the change the device's copy holds
  let rev = 0           // the device copy's number as this page last saw it
  let replace = false   // a restore may replace a file that cannot be read
  let pulled = false    // the chosen place has been read since the page opened
  let owner = ''        // the account the page's data belongs to, when the place has accounts
  let opened = false    // the device's copy has been looked at
  let last: D | null = null   // the page's data as it was when the engine stopped
  let bare = parts.start !== 'moved'   // the page holds nothing but changes made before anything was read
  let keeping: Promise<void> | null = null
  let running: Promise<string> | null = null
  let again: Promise<string> | null = null

  // After a stop the page may hold another place's data, so what is still to send comes from the moment it stopped.
  const current = (): D => last ?? parts.current()
  const say = (message: string) => { if (!stopped) parts.onMessage(message) }
  const copy = (data: D, have: KeptCopy | null, waiting: boolean): KeptCopy =>
    ({ text: serialise(data), rev: (have?.rev ?? 0) + 1, waiting, ...(bare && { early: true }) })
  const nameFor = (who: string) => copyName(file, who)
  const report = () => { if (!stopped) parts.onState({ ...state, keeping: kept !== changes }) }
  const show = (next: D) => { if (stopped) last = next; else take(next) }
  const shown = () => { if (!loaded && !stopped) { loaded = true; parts.onLoaded() } }
  const read = (text: string): D | null => { try { return parse(text) } catch { return null } }

  const keepOnce = async () => {
    const at = changes
    const other: { data: D | null } = { data: null }
    const now = await device.update(nameFor(owner), (have) => {
      // Another open page changed the copy: its changes are merged in, never written over.
      other.data = have !== null && have.rev !== rev ? read(have.text) : null
      const data = other.data === null ? current() : merge(current(), other.data)
      return copy(data, have, true)
    })
    rev = now?.rev ?? rev
    if (other.data !== null) show(merge(current(), other.data))
    kept = at
  }

  /** Writes the page's data to the device until it holds the newest change. */
  const keep = (): Promise<void> => {
    keeping ??= (async () => {
      while (kept !== changes) {
        try {
          await keepOnce()
          state.unsafe = false
        } catch {
          kept = changes
          state.unsafe = true
        }
        report()
      }
    })().finally(() => { keeping = null })
    return keeping
  }

  const takeOtherPages = async () => {
    const have = await device.read(nameFor(owner)).catch(() => null)
    if (have === null || have.rev === rev) return
    const other = read(have.text)
    rev = have.rev
    if (have.waiting) state.waiting = true
    if (other !== null) show(merge(current(), other))
  }

  /** Reads the chosen place and merges it in. True when that changed what is on the page. */
  const pull = async (): Promise<boolean> => {
    let reached = true
    const watched: TextStore = { ...store, read: (name) => store.read(name).catch((e: unknown) => { if (name === file) reached = false; throw e }) }
    let stored: D
    try {
      stored = await saving.load(watched, parts.clock())
    } catch (e) {
      if (!reached) throw e
      if (replace) return false   // the save that follows may replace it
      say(saving.loadFailed)
      throw e
    }
    // The first read with nothing waiting is taken as it is: this device has nothing to add.
    const next = !pulled && !state.waiting ? stored : bare ? merge(stored, current()) : merge(current(), stored)
    pulled = true
    bare = false
    const different = serialise(next) !== serialise(current())
    if (different) show(next)
    shown()
    if (!stopped) parts.onRead()
    return different
  }

  /**
   * Finds out which account the place belongs to, and turns to this device's copy for it. Another account's data on the
   * page never goes to this one: it stays in its own copy, changes still waiting included, until that account is back.
   */
  const checkOwner = async () => {
    const now = (await store.owner?.()) ?? ''
    if (now === '' || now === owner) return
    const early = owner === ''   // the page holds only what was there before the account was known
    let have: KeptCopy | null
    do {
      have = await device.read(nameFor(now)).catch((e: unknown) => { if (early) return null; throw e })
      await keep()
    } while (kept !== changes)
    const data = have === null ? null : read(have.text)
    owner = now
    rev = have?.rev ?? 0
    if (early) {
      if (data !== null) { show(state.waiting ? merge(data, current()) : data); bare = have?.early === true }
      state.waiting ||= have?.waiting === true
    } else {
      show(data ?? saving.empty(parts.clock()))
      state.waiting = have?.waiting === true
      bare = data === null || have?.early === true
      replace = false
      pulled = false
    }
    try {
      await keepSynced()
      // Next time the app opens from this account's copy.
      await device.update(file, (was) => ({ text: '', rev: (was?.rev ?? 0) + 1, waiting: false, owner: now }))
    } catch (e) {
      if (!early) throw e
    }
  }

  const push = async () => {
    const sent = changes
    await saving.save(store, current(), replace)
    if (changes === sent) { state.waiting = false; replace = false }
  }

  /** Puts what is now in step on the device too, unless another page has changed its copy since. */
  const keepSynced = async () => {
    let ours = false
    const now = await device.update(nameFor(owner), (have) => {
      if (have !== null && have.rev !== rev) return null
      ours = true
      // Read here, not before, so a change made meanwhile is kept with it and stays marked as waiting.
      const next = copy(current(), have, state.waiting)
      const same = have !== null && have.text === next.text && have.waiting === next.waiting && have.early === next.early
      return same ? null : next
    })
    if (ours && now !== null) rev = now.rev
    state.unsafe = false
  }

  /** Pages take turns, each starting from what the others kept on this device, so none saves over another's change. */
  const once = async (full: boolean): Promise<string> => {
    await keep()
    // Waiting for its turn is part of syncing, so the page says so.
    if (state.waiting && (store.kind === 'folder' || parts.online())) { state.syncing = true; report() }
    try {
      return await inTurn('sync ' + EDITION.prefix + place, () => inStep(full))
    } finally {
      if (state.syncing) { state.syncing = false; report() }
    }
  }

  const inStep = async (full: boolean): Promise<string> => {
    await takeOtherPages()
    if (!full && pulled && !state.waiting) return 'Up to date'
    if (store.kind !== 'folder' && !parts.online()) {
      state.problem = 'offline'
      if (!loaded) say(NO_COPY_OFFLINE)
      shown()
      report()
      return NOTE_OFFLINE
    }
    state.syncing = true
    report()
    try {
      await checkOwner()
      const different = full || !pulled ? await pull() : false
      if (state.waiting) await push()
      state.problem = ''
      await keepSynced().catch(() => undefined)
      return different ? 'Updated' : 'Up to date'
    } catch (e) {
      if (e instanceof saving.errorType) say(e.message)
      state.problem = store.kind !== 'folder' && !parts.online() ? 'offline' : 'unreachable'
      if (!loaded) say(state.problem === 'offline' ? NO_COPY_OFFLINE : saving.loadFailed)
      shown()
      return state.problem === 'offline' ? NOTE_OFFLINE : NOTE_UNREACHABLE
    } finally {
      state.syncing = false
      report()
    }
  }

  let fullAsked = false
  /** One sync at a time; asked for again while one runs, one more follows it. */
  const ask = (full: boolean): Promise<string> => {
    if (stopped && !state.waiting) return Promise.resolve('')
    fullAsked ||= full
    const begin = (): Promise<string> => {
      const wanted = fullAsked
      fullAsked = false
      running = once(wanted).finally(() => { running = null })
      return running
    }
    if (running === null) return begin()
    again ??= running.then(() => { again = null; return stopped && !state.waiting ? '' : begin() })
    return again
  }

  const open = async () => {
    const whose = await device.read(file).catch(() => null)
    owner = whose?.owner ?? ''
    const have = owner === '' ? whose : await device.read(nameFor(owner)).catch(() => null)
    const data = have === null ? null : read(have.text)
    if (have !== null && data !== null) {
      rev = have.rev
      if (parts.start === 'moved') {
        // Only what never reached this place is brought back; the rest is read from the place itself.
        if (have.waiting) show(merge(current(), data))
      } else {
        show(changes > 0 ? merge(data, current()) : data)
        state.waiting ||= have.waiting
        bare = have.early === true
        shown()
      }
    }
    opened = true
    report()
    // Changes this page is still sending from the last time the app was open go first.
    if (before !== undefined) await Promise.race([before, new Promise((done) => { window.setTimeout(done, LEAVING_MS) })])
    return ask(true)
  }
  const opening = open()

  const onLine = () => { void ask(true) }
  const offLine = () => { if (store.kind !== 'folder') { state.problem = 'offline'; report() } }
  const onScreen = () => { if (document.visibilityState !== 'hidden') void ask(true) }
  window.addEventListener('online', onLine)
  window.addEventListener('offline', offLine)
  window.addEventListener('focus', onScreen)
  document.addEventListener('visibilitychange', onScreen)
  const timer = window.setInterval(onScreen, SYNC_MS)

  const end = () => {
    window.removeEventListener('online', onLine)
    window.removeEventListener('offline', offLine)
    window.removeEventListener('focus', onScreen)
    document.removeEventListener('visibilitychange', onScreen)
    window.clearInterval(timer)
  }

  return {
    changed(replaceUnreadable) {
      changes += 1
      replace ||= replaceUnreadable
      state.waiting = true
      report()
      void opening.then(() => keep()).then(() => ask(false))
      // Kept on the device at once, even while the first read is still going on.
      if (opened) void keep()
    },
    sync: () => ask(true),
    settled: async () => {
      await opening
      await keep()
      while (running !== null || again !== null) await (again ?? running)
    },
    unkept: () => state.waiting && (kept !== changes || state.unsafe),
    stop() {
      last = current()
      stopped = true
      if (!state.waiting) { end(); return }
      const sending = opening.then(() => keep()).then(() => ask(false)).then(() => undefined, () => undefined)
      leaving.set(place, sending)
      void sending.then(() => { if (leaving.get(place) === sending) leaving.delete(place) })
      end()
    },
  }
}

/** How often the chosen place is read again while the app is on screen: once a minute. */
export const SYNC_MS = 60_000
