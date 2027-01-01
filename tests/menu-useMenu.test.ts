// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { SharingApi } from '../src/shared/sharing.ts'
import type { TextStore } from '../src/shared/storage.ts'
import { toggleHave } from '../src/menu/tickOff.ts'
import { MEAL_NAME_BLANK, addMeal } from '../src/menu/meals.ts'
import { DATA_FILE, UNREADABLE_FILE } from '../src/menu/persist.ts'
import { exportJson, parseJson } from '../src/menu/transfer.ts'
import { emptyMenu, type Meal, type MenuData } from '../src/menu/types.ts'
import { LOAD_FAILED, systemClock, useMenu, type Change } from '../src/menu/useMenu.ts'
import { onScreenEveryMinute, type Watch } from '../src/shared/useSharedData.ts'
import { sampleData, sampleMeal } from './menu-fixtures.ts'

const NOW = new Date(2027, 0, 3, 9, 30)
const clock = (): Date => NOW

function memStore(initial: string | null, failWrites = false): TextStore & { files: Map<string, string> } {
  const files = new Map<string, string>()
  if (initial !== null) files.set(DATA_FILE, initial)
  return {
    kind: 'browser', label: 'Test', files,
    read: async (name: string) => files.get(name) ?? null,
    write: async (name: string, text: string) => {
      if (failWrites) throw new Error('disk full')
      files.set(name, text)
    },
  }
}
const tacos = (d: MenuData, now: Date): MenuData => addMeal(d, 'Tacos', now, 'tacos')

describe('useMenu', () => {
  it('starts-empty', () => {
    const { result } = renderHook(() => useMenu(memStore(null), clock))
    expect(result.current.loaded).toBe(false)
    expect(result.current.data).toEqual(emptyMenu())
  })
  it('loads', async () => {
    const { result } = renderHook(() => useMenu(memStore(exportJson(sampleData())), clock))
    await waitFor(() => expect(result.current.loaded).toBe(true))
    expect(result.current.data).toEqual(sampleData())
  })
  it('times what each change did to the week, so two people can change it at once', async () => {
    const { result } = renderHook(() => useMenu(memStore(exportJson(sampleData())), clock))
    await waitFor(() => expect(result.current.loaded).toBe(true))
    act(() => { result.current.run((d, now) => toggleHave(d, 'lime', now)) })
    expect(result.current.data.weeks[0].changed).toMatchObject({ 'have:lime': NOW.toISOString() })
  })
  it('load-failed', async () => {
    const { result } = renderHook(() => useMenu(memStore('junk'), clock))
    await waitFor(() => expect(result.current.loaded).toBe(true))
    expect(result.current.message).toBe(LOAD_FAILED)
    expect(result.current.data).toEqual(emptyMenu())
  })
  it('today', () => {
    const { result } = renderHook(() => useMenu(memStore(null), clock))
    expect(result.current.today).toBe('2027-01-03')
  })
  it('run-ok', async () => {
    const s = memStore(null)
    const { result } = renderHook(() => useMenu(s, clock))
    await waitFor(() => expect(result.current.loaded).toBe(true))
    let ok = false
    act(() => { ok = result.current.run(tacos) })
    expect(ok).toBe(true)
    expect(result.current.data.meals[0].name).toBe('Tacos')
    await waitFor(() => expect(result.current.saveState).toBe('saved'))
    expect(parseJson(s.files.get(DATA_FILE) ?? '').meals[0].updatedAt).toBe(NOW.toISOString())
    const f = memStore(null, true)
    const r2 = renderHook(() => useMenu(f, clock)).result
    await waitFor(() => expect(r2.current.loaded).toBe(true))
    act(() => { r2.current.run(tacos) })
    await waitFor(() => expect(r2.current.saveState).toBe('failed'))
  })
  it('run-error', async () => {
    const { result } = renderHook(() => useMenu(memStore(null), clock))
    await waitFor(() => expect(result.current.loaded).toBe(true))
    let ok = true
    act(() => { ok = result.current.run((d: MenuData, now: Date) => addMeal(d, ' ', now, 'x')) })
    expect(ok).toBe(false)
    expect(result.current.message).toBe(MEAL_NAME_BLANK)
    expect(result.current.data).toEqual(emptyMenu())
    expect(() => act(() => { result.current.run(() => { throw new Error('boom') }) })).toThrow('boom')
  })
  it('save-order', async () => {
    const s = memStore(null)
    const { result } = renderHook(() => useMenu(s, clock))
    await waitFor(() => expect(result.current.loaded).toBe(true))
    act(() => {
      result.current.run((d: MenuData, now: Date) => addMeal(d, 'A', now, 'a'))
      result.current.run((d: MenuData, now: Date) => addMeal(d, 'B', now, 'b'))
    })
    await waitFor(() => expect(result.current.saveState).toBe('saved'))
    expect(parseJson(s.files.get(DATA_FILE) ?? '').meals.map((m: Meal) => m.id)).toEqual(['a', 'b'])
  })
  it('store-switch', async () => {
    const first = memStore(exportJson(sampleData()))
    const second = memStore(exportJson({ version: 1, meals: [sampleMeal('tacos', 'Tacos', [])], weeks: [] }))
    const { result, rerender } = renderHook(({ store }) => useMenu(store, clock), { initialProps: { store: first as TextStore } })
    await waitFor(() => expect(result.current.loaded).toBe(true))
    rerender({ store: second })
    await waitFor(() => expect(result.current.data.meals.map((m: Meal) => m.id)).toEqual(['spag', 'stirfry', 'salad', 'fish', 'pizza', 'tacos']))
    await waitFor(() => expect(parseJson(second.files.get(DATA_FILE) ?? '').meals).toHaveLength(6))
  })
  it('clear-message', async () => {
    const { result } = renderHook(() => useMenu(memStore('junk'), clock))
    await waitFor(() => expect(result.current.message).toBe(LOAD_FAILED))
    act(() => result.current.clearMessage())
    expect(result.current.message).toBe('')
  })
  it('default-clock', () => {
    expect(systemClock()).toBeInstanceOf(Date)
    expect(Math.abs(systemClock().getTime() - Date.now())).toBeLessThan(1000)
  })
  it('replace-unreadable', async () => {
    const s = memStore('junk')
    const { result } = renderHook(() => useMenu(s, clock))
    await waitFor(() => expect(result.current.loaded).toBe(true))
    act(() => { result.current.run(tacos) })
    await waitFor(() => expect(result.current.saveState).toBe('failed'))
    expect(s.files.get(DATA_FILE)).toBe('junk')
    act(() => {
      const runReplacing = result.current.run as (change: Change, replaceUnreadable: boolean) => boolean
      runReplacing((d: MenuData, now: Date) => addMeal(d, 'Soup', now, 'soup'), true)
    })
    await waitFor(() => expect(result.current.saveState).toBe('saved'))
    expect(s.files.get(UNREADABLE_FILE)).toBe('junk')
    expect(parseJson(s.files.get(DATA_FILE) ?? '').meals.map((m: Meal) => m.name)).toEqual(['Tacos', 'Soup'])
  })

  // Sharing (#282 (Apps: share an app with another person through Google Drive, merged automatically)): made-up copies of another person's file.
  const theirs = (name: string, id: string) => exportJson({ ...emptyMenu(), meals: [sampleMeal(id, name, [])] })
  function manualWatch(): { watch: Watch; check: () => void; stopped: () => boolean; started: () => number } {
    let check = () => undefined as void
    let stopped = false
    let started = 0
    return {
      watch: (c: () => void) => { started += 1; check = c; return () => { stopped = true } },
      check: () => check(),
      stopped: () => stopped,
      started: () => started,
    }
  }

  /** Sharing with someone whose whole Menu planner was shared before parts could be chosen, as each of `copies` in turn. */
  function sharing(copies: () => string[]): SharingApi {
    const nobody = () => Promise.reject(new Error('not used here'))
    return {
      load: nobody, share: nobody, accept: nobody, edit: nobody, publish: nobody, stop: nobody, dismiss: nobody,
      check: () => Promise.resolve({
        sharing: { partners: copies().map((_, i) => ({ email: i + '@example.com', file: DATA_FILE, fileId: 'F' + i })), sharedWith: [] },
        copies: copies().map((text, i) => ({ email: i + '@example.com', text, mine: null })),
      }),
    }
  }

  it('others-merge: merges the other copies in after loading, saves, and records the time', async () => {
    const s = memStore(exportJson({ ...emptyMenu(), meals: [sampleMeal('a', 'Tacos', [])] }))
    const w = manualWatch()
    const api = sharing(() => [theirs('Curry', 'b'), 'not a menu'])
    const { result } = renderHook(() => useMenu(s, clock, api, w.watch))
    await waitFor(() => expect(result.current.syncedAt).toEqual(NOW))
    expect(result.current.data.meals.map((m: Meal) => m.name).sort()).toEqual(['Curry', 'Tacos'])
    await waitFor(() => expect(parseJson(s.files.get(DATA_FILE) ?? '').meals).toHaveLength(2))
  })

  it('others-merge: nothing new is not saved, and a failed read changes nothing', async () => {
    const start = exportJson({ ...emptyMenu(), meals: [sampleMeal('a', 'Tacos', [])] })
    const s = memStore(start)
    const writes = vi.spyOn(s, 'write')
    const none = sharing(() => [])
    const { result } = renderHook(() => useMenu(s, clock, none, manualWatch().watch))
    await waitFor(() => expect(result.current.syncedAt).toEqual(NOW))
    expect(writes).not.toHaveBeenCalled()
    const f = memStore(start)
    const offline = { ...sharing(() => []), check: () => Promise.reject(new Error('offline')) }
    const r2 = renderHook(() => useMenu(f, clock, offline, manualWatch().watch)).result
    await waitFor(() => expect(r2.current.loaded).toBe(true))
    expect(r2.current.message).toBe('')
    expect(r2.current.syncedAt).toBeNull()
  })

  it('others-watch: each check merges again; the watch starts once and stops when the hook goes away', async () => {
    const s = memStore(null)
    const w = manualWatch()
    let copies: string[] = []
    const api = sharing(() => copies)
    const { result, unmount, rerender } = renderHook(() => useMenu(s, clock, api, w.watch))
    await waitFor(() => expect(result.current.loaded).toBe(true))
    copies = [theirs('Curry', 'b')]
    act(() => w.check())
    await waitFor(() => expect(result.current.data.meals.map((m: Meal) => m.name)).toEqual(['Curry']))
    rerender()
    expect(w.started()).toBe(1)
    unmount()
    expect(w.stopped()).toBe(true)
  })

  it('others-watch: without sharing there is no watch and no sync time', async () => {
    const w = manualWatch()
    const { result } = renderHook(() => useMenu(memStore(null), clock, undefined, w.watch))
    await waitFor(() => expect(result.current.loaded).toBe(true))
    expect(w.started()).toBe(0)
    expect(result.current.syncedAt).toBeNull()
  })

  it('sync-now: saves what is waiting, then merges the other copies in', async () => {
    const s = memStore(null)
    let copies: string[] = []
    const api = sharing(() => copies)
    const { result } = renderHook(() => useMenu(s, clock, api, manualWatch().watch))
    await waitFor(() => expect(result.current.loaded).toBe(true))
    act(() => { result.current.run(tacos) })
    copies = [theirs('Curry', 'b')]
    act(() => result.current.syncNow())
    await waitFor(() => expect(result.current.data.meals.map((m: Meal) => m.name).sort()).toEqual(['Curry', 'Tacos']))
    await waitFor(() => expect(parseJson(s.files.get(DATA_FILE) ?? '').meals).toHaveLength(2))
  })

  it('watch-default: checks every minute only while on screen, and when the page comes back', () => {
    vi.useFakeTimers()
    try {
      let state: DocumentVisibilityState = 'visible'
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state })
      const check = vi.fn()
      const stop = onScreenEveryMinute(document, window)(check)
      vi.advanceTimersByTime(60000)
      expect(check).toHaveBeenCalledTimes(1)
      state = 'hidden'
      vi.advanceTimersByTime(60000)
      expect(check).toHaveBeenCalledTimes(1)
      state = 'visible'
      document.dispatchEvent(new Event('visibilitychange'))
      expect(check).toHaveBeenCalledTimes(2)
      stop()
      vi.advanceTimersByTime(120000)
      document.dispatchEvent(new Event('visibilitychange'))
      expect(check).toHaveBeenCalledTimes(2)
    } finally {
      vi.useRealTimers()
    }
  })
})
