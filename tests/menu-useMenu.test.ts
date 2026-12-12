// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { TextStore } from '../src/shared/storage.ts'
import { MEAL_NAME_BLANK, addMeal } from '../src/menu/meals.ts'
import { DATA_FILE, UNREADABLE_FILE } from '../src/menu/persist.ts'
import { exportJson, parseJson } from '../src/menu/transfer.ts'
import { emptyMenu, type Meal, type MenuData } from '../src/menu/types.ts'
import { LOAD_FAILED, systemClock, useMenu, type Change } from '../src/menu/useMenu.ts'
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
})
