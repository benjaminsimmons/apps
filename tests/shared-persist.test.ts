import { describe, expect, it } from 'vitest'
import { browserStore, type TextStore } from '../src/shared/storage.ts'
import { loadFile, mergeShared, saveFile, type DataFile } from '../src/shared/persist.ts'

/** Made-up data for the tests: a list of fruit names. */
interface Basket { fruit: string[] }

class BasketError extends Error {}

const BLOCKED = 'The sample basket could not be read.'

const BASKET: DataFile<Basket> = {
  file: 'basket.json',
  unreadableFile: 'basket.unreadable.json',
  empty: () => ({ fruit: [] }),
  parse: (text) => {
    const value: unknown = JSON.parse(text)
    if (typeof value !== 'object' || value === null || !Array.isArray((value as Basket).fruit)) throw new BasketError('Not a basket.')
    return value as Basket
  },
  serialise: (data) => JSON.stringify(data),
  merge: (mine, stored) => ({ fruit: [...mine.fruit, ...stored.fruit.filter((f) => !mine.fruit.includes(f))] }),
  blocked: () => new BasketError(BLOCKED),
}

function mem(): { m: Map<string, string>; store: TextStore } {
  const m = new Map<string, string>()
  return { m, store: browserStore({ getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }, '') }
}

describe('shared persist', () => {
  it('load-empty', async () => {
    const first = await loadFile(mem().store, BASKET)
    expect(first).toEqual({ fruit: [] })
    expect(await loadFile(mem().store, BASKET)).not.toBe(first)
  })
  it('load', async () => {
    const s = mem()
    s.m.set('basket.json', '{"fruit":["apple","pear"]}')
    expect(await loadFile(s.store, BASKET)).toEqual({ fruit: ['apple', 'pear'] })
    s.m.set('basket.json', '{"veg":[]}')
    await expect(loadFile(s.store, BASKET)).rejects.toThrow('Not a basket.')
  })
  it('save-new', async () => {
    const s = mem()
    const d = { fruit: ['plum'] }
    expect(await saveFile(s.store, BASKET, d)).toBe(d)
    expect(s.m.get('basket.json')).toBe('{"fruit":["plum"]}')
    expect(s.m.size).toBe(1)
  })
  it('save-merge', async () => {
    const s = mem()
    s.m.set('basket.json', '{"fruit":["apple","fig"]}')
    const merged = await saveFile(s.store, BASKET, { fruit: ['fig', 'kiwi'] })
    expect(merged).toEqual({ fruit: ['fig', 'kiwi', 'apple'] })
    expect(s.m.get('basket.json')).toBe('{"fruit":["fig","kiwi","apple"]}')
    expect(s.m.has('basket.unreadable.json')).toBe(false)
  })
  it('save-unreadable', async () => {
    const s = mem()
    s.m.set('basket.json', 'junk')
    let caught: unknown = null
    try { await saveFile(s.store, BASKET, { fruit: ['plum'] }) } catch (e) { caught = e }
    expect(caught instanceof BasketError).toBe(true)
    expect((caught as Error).message).toBe(BLOCKED)
    expect(s.m.get('basket.json')).toBe('junk')
    expect(s.m.size).toBe(1)
    await expect(saveFile(s.store, BASKET, { fruit: ['plum'] }, false)).rejects.toThrow(BLOCKED)
    expect(s.m.get('basket.json')).toBe('junk')
  })
  it('save-replace', async () => {
    const s = mem()
    s.m.set('basket.json', 'junk')
    const order: string[] = []
    const store: TextStore = { ...s.store, write: (name, text) => { order.push(name); return s.store.write(name, text) } }
    const d = { fruit: ['plum'] }
    expect(await saveFile(store, BASKET, d, true)).toBe(d)
    expect(s.m.get('basket.unreadable.json')).toBe('junk')
    expect(s.m.get('basket.json')).toBe('{"fruit":["plum"]}')
    expect(order).toEqual(['basket.unreadable.json', 'basket.json'])
  })
  it('save-write-fails', async () => {
    const s = mem()
    s.m.set('basket.json', '{"fruit":["apple"]}')
    const failing: TextStore = { ...s.store, write: () => Promise.reject(new Error('The sample disk is full.')) }
    await expect(saveFile(failing, BASKET, { fruit: ['plum'] })).rejects.toThrow('The sample disk is full.')
    await expect(saveFile(failing, BASKET, { fruit: ['plum'] }, true)).rejects.toThrow('The sample disk is full.')
    expect(s.m.has('basket.unreadable.json')).toBe(false)
    expect(s.m.get('basket.json')).toBe('{"fruit":["apple"]}')
  })

  it('merge-shared: merges each shared copy in, in order', () => {
    const merged = mergeShared(BASKET, { fruit: ['apple'] }, ['{"fruit":["pear"]}', '{"fruit":["plum","apple"]}'])
    expect(merged).toEqual({ fruit: ['apple', 'pear', 'plum'] })
  })

  it('merge-shared: skips a copy that cannot be read', () => {
    expect(mergeShared(BASKET, { fruit: ['apple'] }, ['not json', '{"oops":1}', '{"fruit":["fig"]}'])).toEqual({ fruit: ['apple', 'fig'] })
  })

  it('merge-shared: with no copies, returns the data unchanged', () => {
    const data = { fruit: ['apple'] }
    expect(mergeShared(BASKET, data, [])).toBe(data)
  })
})
