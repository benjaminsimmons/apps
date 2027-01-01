import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { keepAddress, LEAVE_MS } from '../src/keepAddress.ts'
import { beforeLeaving } from '../src/shared/leaving.ts'
import { clearSyncStatus, setSyncStatus, setUnkept } from '../src/shared/syncStatus.ts'

function page(pathname: string, hash: string) {
  const heard: Record<string, () => void> = {}
  const location = { pathname, search: '', hash }
  const win = {
    location,
    history: { replaceState: (_: unknown, __: string, url: string) => { location.hash = url.slice(url.indexOf('#')) } },
    addEventListener: (name: string, listener: () => void) => { heard[name] = listener },
    setTimeout: (run: () => void, ms: number) => setTimeout(run, ms),
  } as unknown as Window
  return { win, location, open: (next: string) => { location.hash = next; heard.hashchange() }, hide: () => { heard.pagehide() } }
}

describe('keepAddress', () => {
  const leave = vi.fn()
  beforeEach(() => { vi.useFakeTimers(); leave.mockReset() })
  afterEach(() => { vi.useRealTimers(); setUnkept(null); clearSyncStatus() })

  it('an old address leaves at once and shows nothing', () => {
    expect(keepAddress(page('/apps/', '#/menu').win, leave)).toBe(false)
    expect(leave).toHaveBeenCalledExactlyOnceWith('/apps/menu/#/menu')
  })
  it('an app opened at its own address starts on its first page', () => {
    const { win, location } = page('/apps/menu/', '')
    expect(keepAddress(win, leave)).toBe(true)
    expect(location.hash).toBe('#/menu')
    expect(leave).not.toHaveBeenCalled()
  })
  it('a link to another app leaves, and one within the app does not', () => {
    const p = page('/apps/menu/', '#/menu')
    keepAddress(p.win, leave)
    p.open('#/menu/pick')
    expect(leave).not.toHaveBeenCalled()
    p.open('#/trip')
    expect(leave).toHaveBeenCalledExactlyOnceWith('/apps/trip/#/trip')
  })
  it('waits for a change to be kept, then for it to be sent, before leaving', () => {
    const p = page('/apps/planner/', '#/planner')
    keepAddress(p.win, leave)
    setUnkept(() => true)
    p.open('#/menu')
    vi.advanceTimersByTime(200)
    expect(leave).not.toHaveBeenCalled()
    setUnkept(() => false)
    setSyncStatus({ place: 'Google Drive', waiting: true, syncing: true, problem: '', sync: null })
    vi.advanceTimersByTime(200)
    expect(leave).not.toHaveBeenCalled()
    clearSyncStatus()
    vi.advanceTimersByTime(200)
    expect(leave).toHaveBeenCalledTimes(1)
  })
  it('what is only typed is saved first, and that save is waited for; also when the page goes by itself', () => {
    const p = page('/apps/planner/', '#/planner')
    keepAddress(p.win, leave)
    const save = vi.fn(() => setUnkept(() => true))
    const stop = beforeLeaving(save)
    p.open('#/planner/settings')
    expect(save).not.toHaveBeenCalled()
    p.open('#/menu')
    expect(save).toHaveBeenCalledTimes(1)
    expect(leave).not.toHaveBeenCalled()
    setUnkept(null)
    vi.advanceTimersByTime(200)
    expect(leave).toHaveBeenCalledTimes(1)
    p.hide()
    expect(save).toHaveBeenCalledTimes(2)
    stop()
    p.hide()
    expect(save).toHaveBeenCalledTimes(2)
  })
  it('does not wait for ever, and going back while it waits stays', () => {
    const p = page('/apps/planner/', '#/planner')
    keepAddress(p.win, leave)
    setUnkept(() => true)
    p.open('#/menu')
    p.open('#/planner')
    vi.advanceTimersByTime(LEAVE_MS * 2)
    expect(leave).not.toHaveBeenCalled()
    p.open('#/menu')
    vi.advanceTimersByTime(LEAVE_MS + 100)
    expect(leave).toHaveBeenCalledTimes(1)
  })
})
