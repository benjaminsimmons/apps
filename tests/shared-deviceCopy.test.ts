import { describe, expect, it } from 'vitest'
import { deviceCopy } from '../src/shared/deviceCopy.ts'
import { fakeIdb } from './fake-idb.ts'

describe('deviceCopy', () => {
  it('kept: a copy is there for the next page, and each file is its own', async () => {
    const idb = fakeIdb()
    const copy = deviceCopy(idb, 'apps:device-drive')
    expect(await copy.read('menu.json')).toBeNull()
    expect(await copy.update('menu.json', (have) => ({ text: 'soup', rev: (have?.rev ?? 0) + 1, waiting: true }))).toEqual({ text: 'soup', rev: 1, waiting: true })
    expect(await deviceCopy(idb, 'apps:device-drive').read('menu.json')).toEqual({ text: 'soup', rev: 1, waiting: true })
    expect(await copy.read('trip.json')).toBeNull()
    expect(await deviceCopy(idb, 'apps:device-folder').read('menu.json')).toBeNull()
  })
  it('left: null leaves the copy as it is', async () => {
    const copy = deviceCopy(fakeIdb(), 'db')
    await copy.update('f', () => ({ text: 'a', rev: 1, waiting: false }))
    expect(await copy.update('f', () => null)).toEqual({ text: 'a', rev: 1, waiting: false })
  })
  it('silent: a database that does not answer is waited for once only', async () => {
    let asked = 0
    const never = { open: () => { asked += 1; return {} } } as unknown as IDBFactory
    const copy = deviceCopy(never, 'db', 5)
    await expect(copy.read('f')).rejects.toThrow('did not answer')
    await expect(copy.read('f')).rejects.toThrow('did not answer')
    expect(asked).toBe(1)
  })
})
