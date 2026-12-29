/** Longer than this for another page's turn, and this page goes ahead, so a page that has stalled never holds up the rest. */
export const TURN_WAIT_MS = 10_000

/** The browser's locks, or null where there are none (an old browser, or a test). */
const browserLocks = (): LockManager | null => (typeof navigator !== 'undefined' && 'locks' in navigator ? navigator.locks : null)

/**
 * Runs `work` while no other open page of the apps runs work of the same `name`. Two pages that each read a file, merge
 * and save it at the same moment would otherwise leave out one page's change (Planner and App Builder share a file).
 */
export async function inTurn<T>(name: string, work: () => Promise<T>, locks: LockManager | null = browserLocks(), waitMs = TURN_WAIT_MS): Promise<T> {
  if (locks === null) return work()
  const tooLong = new AbortController()
  const timer = setTimeout(() => { tooLong.abort() }, waitMs)
  let started = false
  try {
    return await locks.request(name, { signal: tooLong.signal }, () => {
      started = true
      clearTimeout(timer)
      return work()
    }) as T
  } catch (e) {
    if (started) throw e
    return await work()
  } finally {
    clearTimeout(timer)
  }
}
