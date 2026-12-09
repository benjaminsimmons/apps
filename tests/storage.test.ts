import { describe, expect, it } from 'vitest'
import { browserStore, type KeyValue } from '../src/shared/storage.ts'

function memory(): KeyValue & { data: Map<string, string> } {
  const data = new Map<string, string>()
  return { data, getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) }
}

describe('storage', () => {
  it('browser-kind', () => {
    const s = browserStore(memory())
    expect(s.kind).toBe('browser')
    expect(s.label).toBe('This browser')
  })
  it('browser-prefix', async () => {
    const kv = memory()
    await browserStore(kv).write('planner.json', '{}')
    expect(kv.data.get('apps:planner.json')).toBe('{}')
    await browserStore(kv, 'x/').write('a.txt', 'hi')
    expect(kv.data.get('x/a.txt')).toBe('hi')
  })
  it('browser-read', async () => {
    const kv = memory()
    kv.data.set('apps:a.txt', 'hello')
    const s = browserStore(kv)
    expect(await s.read('a.txt')).toBe('hello')
    expect(await s.read('missing.txt')).toBeNull()
  })
  it('browser-write', async () => {
    const s = browserStore(memory())
    await s.write('a.txt', 'one')
    await s.write('a.txt', 'two')
    expect(await s.read('a.txt')).toBe('two')
  })
})
