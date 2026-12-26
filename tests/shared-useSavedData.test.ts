// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { TextStore } from '../src/shared/storage.ts'
import { useSavedData, type Saving } from '../src/shared/useSavedData.ts'

class ListError extends Error {}
const NOW = new Date('2027-01-10T09:30:00.000Z')
const clock = () => NOW
const add = (item: string) => (data: string[]) => [...data, item]

/** A store that holds its writes until `release`, so a test can see what happens while a save is in progress. */
function slowStore(text: string | null) {
  const s = { text, writes: [] as string[], held: [] as (() => void)[], hold: false, fail: false }
  const store: TextStore = {
    kind: 'browser', label: 'Test',
    read: async () => s.text,
    write: async (_name, next) => {
      if (s.hold) await new Promise<void>((done) => { s.held.push(done) })
      if (s.fail) throw new Error('disk full')
      s.text = next
      s.writes.push(next)
    },
  }
  return { s, store }
}
const SAVING: Saving<string[]> = {
  file: 'list', parse: (text) => text.split(','), serialise: (data) => data.join(','),
  empty: () => [],
  load: async (store) => {
    const text = await store.read('list')
    if (text === 'junk') throw new Error('not a list')
    return text === null ? [] : text.split(',')
  },
  save: (store, data) => store.write('list', data.join(',')),
  merge: (mine, stored) => [...new Set([...stored, ...mine])],
  errorType: ListError,
  loadFailed: 'Could not be read.',
}
const start = (store: TextStore, afterLoad?: () => void) =>
  renderHook((p: { store: TextStore }) => useSavedData(p.store, SAVING, clock, afterLoad), { initialProps: { store } })

describe('useSavedData', () => {
  it('load: it starts empty, then shows the file, and saves nothing by loading', async () => {
    const { s, store } = slowStore('a,b')
    const afterLoad = vi.fn()
    const { result } = start(store, afterLoad)
    expect(result.current.data).toEqual([])
    expect(result.current.hasLoaded()).toBe(false)
    await waitFor(() => expect(result.current.loaded).toBe(true))
    expect(result.current.data).toEqual(['a', 'b'])
    expect(afterLoad).toHaveBeenCalledTimes(1)
    expect(s.writes).toEqual([])
  })
  it('early-change: a change made before the file has loaded is kept on the page and saved with the file', async () => {
    const { s, store } = slowStore('a,b')
    let release = () => {}
    // The load reads the file, then takes a while to come back.
    const held: TextStore = { ...store, read: async (name) => { const text = store.read(name); await new Promise<void>((done) => { release = done }); return text } }
    const { result } = start(held)
    act(() => { result.current.run(add('x')) })
    await act(async () => { release() })
    await waitFor(() => expect(result.current.loaded).toBe(true))
    // The file's data is merged in as `mine`, the early change as `stored`, so the file's own records come first in Planner.
    expect([...result.current.data].sort()).toEqual(['a', 'b', 'x'])
    await waitFor(() => expect(s.text?.split(',').sort()).toEqual(['a', 'b', 'x']))
  })
  it('load-failed: it says so, and nothing is written over the file', async () => {
    const { s, store } = slowStore('junk')
    const afterLoad = vi.fn()
    const { result } = start(store, afterLoad)
    await waitFor(() => expect(result.current.message).toBe('Could not be read.'))
    expect(result.current.loaded).toBe(true)
    expect(afterLoad).not.toHaveBeenCalled()
    expect(s.text).toBe('junk')
  })
  it('order: changes made during a save are all kept, saved one at a time, and the last save has them all', async () => {
    const { s, store } = slowStore(null)
    const { result } = start(store)
    await waitFor(() => expect(result.current.loaded).toBe(true))
    s.hold = true
    act(() => { result.current.run(add('a')); result.current.run(add('b')) })
    await waitFor(() => expect(s.held).toHaveLength(1))
    act(() => { result.current.run(add('c')) })
    expect(result.current.isSaving()).toBe(true)
    expect(result.current.saveState).toBe('saving')
    s.hold = false
    await act(async () => { s.held[0](); await result.current.whenSaved() })
    await waitFor(() => expect(result.current.isSaving()).toBe(false))
    expect(s.writes).toHaveLength(3)
    expect(s.text).toBe('a,b,c')
    expect(result.current.saveState).toBe('saved')
  })
  it('save-failed: the change stays on the page, and the next save has it', async () => {
    const { s, store } = slowStore(null)
    const { result } = start(store)
    await waitFor(() => expect(result.current.loaded).toBe(true))
    s.fail = true
    act(() => { result.current.run(add('a')) })
    await waitFor(() => expect(result.current.saveState).toBe('failed'))
    expect(result.current.data).toEqual(['a'])
    s.fail = false
    act(() => { result.current.run(add('b')) })
    await waitFor(() => expect(result.current.saveState).toBe('saved'))
    expect(s.text).toBe('a,b')
  })
  it('error: the app\'s own error is shown and changes nothing, and any other error is thrown on', async () => {
    const { s, store } = slowStore('a')
    const { result } = start(store)
    await waitFor(() => expect(result.current.loaded).toBe(true))
    act(() => { expect(result.current.run(() => { throw new ListError('Give it a name.') })).toBe(false) })
    expect(result.current.message).toBe('Give it a name.')
    expect(result.current.data).toEqual(['a'])
    expect(() => result.current.run(() => { throw new TypeError('bug') })).toThrow('bug')
    act(() => result.current.clearMessage())
    expect(result.current.message).toBe('')
    expect(s.writes).toEqual([])
  })
  it('switch: changing where the data is kept merges both and saves them in the new place', async () => {
    const one = slowStore('a')
    const two = slowStore('b')
    const { result, rerender } = start(one.store)
    await waitFor(() => expect(result.current.data).toEqual(['a']))
    rerender({ store: two.store })
    await waitFor(() => expect(two.s.text).toBe('b,a'))
    expect(result.current.data).toEqual(['b', 'a'])
    expect(one.s.text).toBe('a')
  })
  it('switch-after-failed-load: a change made after a failed load is kept, with everything in the new place', async () => {
    const bad = slowStore('junk')
    const good = slowStore('b')
    const { result, rerender } = start(bad.store)
    await waitFor(() => expect(result.current.loaded).toBe(true))
    act(() => { result.current.run(add('a')) })
    rerender({ store: good.store })
    await waitFor(() => expect(good.s.text).toBe('b,a'))
    expect(result.current.data).toEqual(['b', 'a'])
  })
  it('switch-while-saving: the save in progress finishes in the old place, and the change reaches the new one', async () => {
    const one = slowStore(null)
    const two = slowStore('b')
    const { result, rerender } = start(one.store)
    await waitFor(() => expect(result.current.loaded).toBe(true))
    one.s.hold = true
    act(() => { result.current.run(add('a')) })
    await waitFor(() => expect(one.s.held).toHaveLength(1))
    rerender({ store: two.store })
    await waitFor(() => expect(result.current.data).toEqual(['b', 'a']))
    await act(async () => { one.s.held[0](); await result.current.whenSaved() })
    await waitFor(() => expect(two.s.text).toBe('b,a'))
    expect(one.s.text).toBe('a')
  })
  it('switch-twice: only the last place chosen is shown and saved to', async () => {
    const [one, two, three] = [slowStore('a'), slowStore('b'), slowStore('c')]
    const { result, rerender } = start(one.store)
    await waitFor(() => expect(result.current.loaded).toBe(true))
    rerender({ store: two.store })
    rerender({ store: three.store })
    await waitFor(() => expect(three.s.text).toBe('c,a'))
    expect(result.current.data).toEqual(['c', 'a'])
    expect(two.s.text).toBe('b')
  })
  it('replace-unreadable: only the save that asked for it may replace the file', async () => {
    const save = vi.fn(async () => undefined)
    const saving = { ...SAVING, save }
    const { store } = slowStore(null)
    const { result } = renderHook(() => useSavedData(store, saving, clock))
    await waitFor(() => expect(result.current.loaded).toBe(true))
    act(() => { result.current.run(add('a')); result.current.run(add('b'), true); result.current.run(add('c')) })
    await act(async () => { await result.current.whenSaved() })
    expect(save.mock.calls.map((c) => (c as unknown[])[2])).toEqual([false, true, false])
  })
  it('take: newer data can be shown without saving it', async () => {
    const { s, store } = slowStore('a')
    const { result } = start(store)
    await waitFor(() => expect(result.current.loaded).toBe(true))
    act(() => result.current.take(['a', 'z']))
    expect(result.current.data).toEqual(['a', 'z'])
    expect(result.current.current()).toEqual(['a', 'z'])
    expect(s.writes).toEqual([])
  })
  it('clock: a new clock on each render does not load the file again', async () => {
    const load = vi.fn(SAVING.load)
    const saving = { ...SAVING, load }
    const { store } = slowStore('a')
    const { result, rerender } = renderHook(() => useSavedData(store, saving, () => new Date(NOW)))
    await waitFor(() => expect(result.current.loaded).toBe(true))
    rerender()
    rerender()
    expect(load).toHaveBeenCalledTimes(1)
  })
})
