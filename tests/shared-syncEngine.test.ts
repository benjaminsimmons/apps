// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { DeviceCopy, KeptCopy } from '../src/shared/deviceCopy.ts'
import type { TextStore } from '../src/shared/storage.ts'
import { NO_COPY_OFFLINE, NOTE_OFFLINE, NOTE_UNREACHABLE } from '../src/shared/syncEngine.ts'
import { syncStatus } from '../src/shared/syncStatus.ts'
import { useSavedData, type Saving } from '../src/shared/useSavedData.ts'

class ListError extends Error {}
const clock = () => new Date('2027-01-10T09:30:00.000Z')
const add = (item: string) => (data: string[]) => [...data, item]
const parse = (text: string) => { if (text === 'junk') throw new Error('not a list'); return text === '' ? [] : text.split(',') }
const serialise = (data: string[]) => data.join(',')
const merge = (mine: string[], stored: string[]) => [...new Set([...mine, ...stored])]
const SAVING: Saving<string[]> = {
  file: 'list', parse, serialise, merge,
  empty: () => [],
  load: async (store) => parse((await store.read('list')) ?? ''),
  save: async (store, data, replace) => {
    const text = await store.read('list')
    if (text === 'junk' && !replace) throw new ListError('Not saved over it.')
    await store.write('list', serialise(text === null || text === 'junk' ? data : merge(data, parse(text))))
  },
  errorType: ListError, loadFailed: 'Could not be read.',
}

/** A device's own copies, kept between page loads, and a place that can be out of reach, slow or another account's. */
function setUp(text: string | null = null, copy: KeptCopy | null = null) {
  const files = new Map<string, KeptCopy>(copy === null ? [] : [['list', copy]])
  const s = { text, down: false, deviceDown: false, owner: undefined as string | undefined, writes: 0, gate: null as Promise<void> | null, files }
  const device: DeviceCopy = {
    read: async (name) => { if (s.deviceDown) throw new Error('no device'); return files.get(name) ?? null },
    update: async (name, make) => {
      if (s.deviceDown) throw new Error('no device')
      const next = make(files.get(name) ?? null)
      if (next !== null) files.set(name, next)
      return files.get(name) ?? null
    },
  }
  const store = (): TextStore => ({
    kind: 'drive', label: 'Google Drive', device,
    read: async () => { await s.gate; if (s.down) throw new Error('down'); return s.text },
    write: async (_name, next) => { await s.gate; if (s.down) throw new Error('down'); s.writes += 1; s.text = next },
    ...(s.owner !== undefined && { owner: async () => s.owner ?? '' }),
  })
  return { s, store, kept: () => files.get('list') }
}
const start = (store: TextStore) => renderHook((p: { store: TextStore }) => useSavedData(p.store, SAVING, clock), { initialProps: { store } })
const net = (on: boolean) => { vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(on) }
const backOnline = async () => { net(true); await act(async () => { window.dispatchEvent(new Event('online')) }) }

describe('a store with a copy on this device', () => {
  beforeEach(() => net(true))
  afterEach(() => { vi.restoreAllMocks() })

  it('first-open: reads the chosen place and keeps a copy on this device', async () => {
    const t = setUp('a,b')
    const { result } = start(t.store())
    await waitFor(() => expect(result.current.data).toEqual(['a', 'b']))
    await waitFor(() => expect(t.kept()).toMatchObject({ text: 'a,b', waiting: false }))
    expect(t.s.writes).toBe(0)
    expect(result.current.saveState).toBe('saved')
  })
  it('open-first: shows the device copy before the chosen place answers, then what changed there', async () => {
    const t = setUp('a,b', { text: 'a', rev: 4, waiting: false })
    let release = () => {}
    t.s.gate = new Promise((done) => { release = done })
    const { result } = start(t.store())
    await waitFor(() => expect(result.current.data).toEqual(['a']))
    expect(result.current.loaded).toBe(true)
    release()
    await waitFor(() => expect(result.current.data).toEqual(['a', 'b']))
  })
  it('offline: a change is still there after closing and opening, and syncs with other changes when the internet returns', async () => {
    const t = setUp('a,other', { text: 'a', rev: 1, waiting: false })
    net(false)
    const first = start(t.store())
    await waitFor(() => expect(first.result.current.loaded).toBe(true))
    act(() => { first.result.current.run(add('x')) })
    await waitFor(() => expect(t.kept()).toMatchObject({ text: 'a,x', waiting: true }))
    await waitFor(() => expect(first.result.current.saveState).toBe('waiting'))
    expect(syncStatus()).toMatchObject({ place: 'Google Drive', waiting: true, problem: 'offline' })
    first.unmount()
    const { result } = start(t.store())
    await waitFor(() => expect(result.current.data).toEqual(['a', 'x']))
    expect(t.s.writes).toBe(0)
    await backOnline()
    await waitFor(() => expect(t.s.text).toBe('a,x,other'))
    await waitFor(() => expect(result.current.saveState).toBe('saved'))
    expect(result.current.data).toEqual(['a', 'x', 'other'])
    expect(t.kept()).toMatchObject({ text: 'a,x,other', waiting: false })
    expect(syncStatus()).toMatchObject({ waiting: false, problem: '' })
  })
  it('no-copy: with no internet and nothing on this device it says so, and an early change is kept behind the file', async () => {
    const t = setUp('a')
    net(false)
    const first = start(t.store())
    await waitFor(() => expect(first.result.current.message).toBe(NO_COPY_OFFLINE))
    act(() => { first.result.current.run(add('x')) })
    await waitFor(() => expect(t.kept()).toMatchObject({ text: 'x', waiting: true, early: true }))
    first.unmount()
    net(true)
    const { result } = start(t.store())
    await waitFor(() => expect(t.s.text).toBe('a,x'))
    await waitFor(() => expect(result.current.data).toEqual(['a', 'x']))
    await waitFor(() => expect(t.kept()?.early).toBeUndefined())
  })
  it('out-of-reach: a failed sync keeps the change on this device, and Sync sends it', async () => {
    const t = setUp('a')
    const { result } = start(t.store())
    await waitFor(() => expect(result.current.data).toEqual(['a']))
    t.s.down = true
    act(() => { result.current.run(add('x')) })
    await waitFor(() => expect(syncStatus().problem).toBe('unreachable'))
    expect(result.current.saveState).toBe('waiting')
    await act(async () => { expect(await syncStatus().sync?.()).toBe(NOTE_UNREACHABLE) })
    t.s.down = false
    await act(async () => { expect(await syncStatus().sync?.()).toBe('Up to date') })
    expect(t.s.text).toBe('a,x')
    t.s.text = 'a,x,new'
    await act(async () => { expect(await syncStatus().sync?.()).toBe('Updated') })
    expect(result.current.data).toEqual(['a', 'x', 'new'])
    net(false)
    await act(async () => { expect(await syncStatus().sync?.()).toBe(NOTE_OFFLINE) })
  })
  it('while-sending: a change made during a sync is sent after it', async () => {
    const t = setUp('a')
    const { result } = start(t.store())
    await waitFor(() => expect(result.current.data).toEqual(['a']))
    let release = () => {}
    t.s.gate = new Promise((done) => { release = done })
    act(() => { result.current.run(add('x')) })
    await waitFor(() => expect(syncStatus().syncing).toBe(true))
    act(() => { result.current.run(add('y')) })
    release()
    await waitFor(() => expect(t.s.text).toBe('a,x,y'))
    await waitFor(() => expect(t.kept()).toMatchObject({ text: 'a,x,y', waiting: false }))
  })
  it('leaving: a change made just before leaving the app still reaches the chosen place', async () => {
    const t = setUp('a')
    const { result, unmount } = start(t.store())
    await waitFor(() => expect(result.current.data).toEqual(['a']))
    act(() => { result.current.run(add('x')) })
    unmount()
    expect(syncStatus().sync).toBeNull()
    await waitFor(() => expect(t.s.text).toBe('a,x'))
    await waitFor(() => expect(t.kept()).toMatchObject({ waiting: false }))
  })
  it('opened-and-closed: leaving before the app has opened does not hold up opening it again', async () => {
    const t = setUp('a', { text: 'x', rev: 1, waiting: true })
    const quick = start(t.store())
    act(() => { quick.result.current.run(add('y')) })
    quick.unmount()
    const { result } = start(t.store())
    await waitFor(() => expect(result.current.saveState).toBe('saved'))
    await waitFor(() => expect(t.s.text?.split(',').sort()).toEqual(['a', 'x', 'y']))
  })
  it('said-once-kept: it says waiting only once the change is on this device', async () => {
    const t = setUp('a', { text: 'a', rev: 1, waiting: false })
    net(false)
    const { result } = start(t.store())
    await waitFor(() => expect(result.current.loaded).toBe(true))
    await act(async () => { await result.current.whenSaved() })
    act(() => { result.current.run(add('x')) })
    expect(result.current.saveState).toBe('saving')
    await waitFor(() => expect(result.current.saveState).toBe('waiting'))
    expect(t.kept()).toMatchObject({ text: 'a,x', waiting: true })
  })
  it('two-pages: another page\'s change to the device copy is merged, not written over', async () => {
    const t = setUp('a')
    const { result } = start(t.store())
    await waitFor(() => expect(t.kept()?.text).toBe('a'))
    net(false)
    t.s.files.set('list', { text: 'a,tab2', rev: 9, waiting: true })
    act(() => { result.current.run(add('x')) })
    await waitFor(() => expect(result.current.data).toEqual(['a', 'x', 'tab2']))
    expect(t.kept()).toMatchObject({ text: 'a,x,tab2', rev: 10, waiting: true })
  })
  it('other-account: one account\'s waiting changes never go to another, and wait for the first to return', async () => {
    const t = setUp('mine', null)
    t.s.owner = 'one@example.com'
    const one = start(t.store())
    await waitFor(() => expect(t.kept()?.owner).toBe('one@example.com'))
    net(false)
    act(() => { one.result.current.run(add('secret')) })
    await waitFor(() => expect(t.s.files.get('list of one@example.com')).toMatchObject({ text: 'mine,secret', waiting: true }))
    one.unmount()
    net(true)
    t.s.owner = 'two@example.com'
    t.s.text = 'theirs'
    const two = start(t.store())
    await waitFor(() => expect(two.result.current.data).toEqual(['theirs']))
    await act(async () => { await two.result.current.whenSaved() })
    expect(t.s.text).toBe('theirs')
    expect(t.s.files.get('list of two@example.com')).toMatchObject({ text: 'theirs', waiting: false })
    expect(t.s.files.get('list of one@example.com')).toMatchObject({ text: 'mine,secret', waiting: true })
    two.unmount()
    t.s.owner = 'one@example.com'
    t.s.text = 'mine'
    const back = start(t.store())
    await waitFor(() => expect(t.s.text).toBe('mine,secret'))
    await waitFor(() => expect(back.result.current.data).toEqual(['mine', 'secret']))
  })
  it('no-device: when this device cannot keep a copy, changes still go to the chosen place', async () => {
    const t = setUp('a')
    t.s.deviceDown = true
    const { result } = start(t.store())
    await waitFor(() => expect(result.current.data).toEqual(['a']))
    act(() => { result.current.run(add('x')) })
    await waitFor(() => expect(t.s.text).toBe('a,x'))
    await waitFor(() => expect(result.current.saveState).toBe('saved'))
    net(false)
    act(() => { result.current.run(add('y')) })
    await waitFor(() => expect(result.current.saveState).toBe('failed'))
    const closing = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(closing)
    expect(closing.defaultPrevented).toBe(true)
  })
  it('closing: no warning once the change is kept on this device', async () => {
    const t = setUp('a')
    const { result } = start(t.store())
    await waitFor(() => expect(result.current.data).toEqual(['a']))
    net(false)
    act(() => { result.current.run(add('x')) })
    const soon = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(soon)
    expect(soon.defaultPrevented).toBe(true)
    await waitFor(() => expect(t.kept()?.waiting).toBe(true))
    await act(async () => { await result.current.whenSaved() })
    const later = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(later)
    expect(later.defaultPrevented).toBe(false)
  })
  it('unreadable: a file that cannot be read is not written over, unless a restore says so', async () => {
    const t = setUp('junk', { text: 'a', rev: 1, waiting: false })
    const { result } = start(t.store())
    await waitFor(() => expect(result.current.message).toBe('Could not be read.'))
    expect(result.current.data).toEqual(['a'])
    act(() => { result.current.run(add('x')) })
    await act(async () => { await result.current.whenSaved() })
    expect(t.s.text).toBe('junk')
    act(() => { result.current.run(add('y'), true) })
    await waitFor(() => expect(t.s.text).toBe('a,x,y'))
  })
})
