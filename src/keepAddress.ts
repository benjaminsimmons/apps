import { addressFor, placeOf } from './shared/appAddress.ts'
import { saveTyped } from './shared/leaving.ts'
import { syncStatus, unkeptChange } from './shared/syncStatus.ts'

/** Leaving waits this long at most for a change to be kept on the device, or to finish being sent. */
export const LEAVE_MS = 3000
const LOOK_MS = 50

const saving = () => unkeptChange() || (syncStatus().waiting && syncStatus().syncing)

/**
 * Keeps each app at its own address, so each installs on its own: an address from before, or a link to another app, goes
 * on to the right one, once the last change is safe. True when this page is where it belongs and should be shown.
 */
export function keepAddress(win: Window, leave: (url: string) => void): boolean {
  const { app } = placeOf(win.location.pathname)
  if (app !== '' && win.location.hash === '') win.history.replaceState(null, '', win.location.pathname + win.location.search + '#/' + app)
  const other = () => addressFor(win.location.pathname, win.location.hash)
  const first = other()
  if (first !== null) { leave(first); return false }
  // Back to another app's page, closing and reloading give no other warning.
  win.addEventListener('pagehide', saveTyped)
  let leaving = false
  win.addEventListener('hashchange', () => {
    if (leaving || other() === null) return
    leaving = true
    saveTyped()
    const until = Date.now() + LEAVE_MS
    const go = () => {
      if (saving() && Date.now() < until) { win.setTimeout(go, LOOK_MS); return }
      leaving = false
      const now = other()   // Back may have been pressed meanwhile
      if (now !== null) leave(now)
    }
    go()
  })
  return true
}
