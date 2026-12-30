// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { DeviceCopy, KeptCopy } from '../src/shared/deviceCopy.ts'
import { sendWaiting } from '../src/shared/sendWaiting.ts'
import type { TextStore } from '../src/shared/storage.ts'
import type { Saving } from '../src/shared/useSavedData.ts'

const parse = (text: string) => (text === '' ? [] : text.split(','))
const merge = (mine: string[], stored: string[]) => [...new Set([...mine, ...stored])]
const SAVING: Saving<string[]> = {
  file: 'list', parse, serialise: (d) => d.join(','), merge, empty: () => [], errorType: Error, loadFailed: 'Could not be read.',
  load: async (store) => parse((await store.read('list')) ?? ''),
  save: async (store, data) => { await store.write('list', merge(data, parse((await store.read('list')) ?? '')).join(',')) },
}
const clock = () => new Date('2027-01-10T09:30:00.000Z')

function setUp(copies: Record<string, KeptCopy>, owner?: string) {
  const files = new Map(Object.entries(copies))
  const s = { text: 'theirs', down: false, calls: 0, files }
  const device: DeviceCopy = {
    read: async (name) => files.get(name) ?? null,
    update: async (name, make) => { const next = make(files.get(name) ?? null); if (next !== null) files.set(name, next); return files.get(name) ?? null },
  }
  const reach = () => { s.calls += 1; if (s.down) throw new Error('down') }
  const store: TextStore = {
    kind: 'drive', label: 'Google Drive', device, read: async () => { reach(); return s.text }, write: async (_n, text) => { reach(); s.text = text },
    ...(owner !== undefined && { owner: async () => owner }),
  }
  return { s, store }
}

describe('sendWaiting', () => {
  afterEach(() => { vi.restoreAllMocks() })
  it('sends what is waiting, joined with what is there, and marks it sent', async () => {
    const { s, store } = setUp({ list: { text: 'mine', rev: 3, waiting: true } })
    await sendWaiting(store, SAVING, clock)
    expect(s.text.split(',').sort()).toEqual(['mine', 'theirs'])
    expect(s.files.get('list')?.waiting).toBe(false)
  })
  it('asks the place for nothing when nothing is waiting, or nothing is kept', async () => {
    for (const copies of [{ list: { text: 'mine', rev: 3, waiting: false } }, {}] as Record<string, KeptCopy>[]) {
      const { s, store } = setUp(copies)
      await sendWaiting(store, SAVING, clock)
      expect(s.calls).toBe(0)
    }
  })
  it('keeps the change waiting when the place cannot be reached, or there is no internet', async () => {
    const { s, store } = setUp({ list: { text: 'mine', rev: 3, waiting: true } })
    s.down = true
    await sendWaiting(store, SAVING, clock)
    expect(s.files.get('list')).toMatchObject({ text: 'mine', waiting: true })
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    s.calls = 0
    await sendWaiting(store, SAVING, clock)
    expect([s.calls, s.text]).toEqual([0, 'theirs'])
  })
  it('leaves alone a copy that cannot be read', async () => {
    const { s, store } = setUp({ list: { text: 'junk', rev: 3, waiting: true } })
    await sendWaiting(store, { ...SAVING, parse: (text) => { if (text === 'junk') throw new Error('not a list'); return parse(text) } }, clock)
    expect(s.files.get('list')).toEqual({ text: 'junk', rev: 3, waiting: true })
    expect(s.calls).toBe(0)
  })
  it('one account\'s waiting change is sent to that account, never to another', async () => {
    const copies = () => ({ list: { text: '', rev: 1, waiting: false, owner: 'a' }, 'list of a': { text: 'mine', rev: 3, waiting: true } })
    const same = setUp(copies(), 'a')
    await sendWaiting(same.store, SAVING, clock)
    expect(same.s.text).toContain('mine')
    const other = setUp(copies(), 'b')
    await sendWaiting(other.store, SAVING, clock)
    expect(other.s.text).toBe('theirs')
    expect(other.s.files.get('list of a')).toMatchObject({ text: 'mine', waiting: true })
  })
})
