import { describe, expect, it } from 'vitest'
import type { DeviceCopy, KeptCopy } from '../src/shared/deviceCopy.ts'
import { isOldName, movedCopies, oldName } from '../src/shared/oldNames.ts'

const kept = (text: string, rev = 1): KeptCopy => ({ text, rev, waiting: true })
function device(files: Record<string, KeptCopy>) {
  const m = new Map(Object.entries(files))
  const copies: DeviceCopy = {
    read: (name) => Promise.resolve(m.get(name) ?? null),
    update: (name, make) => {
      const have = m.get(name) ?? null
      const next = make(have)
      if (next !== null) m.set(name, next)
      return Promise.resolve(next ?? have)
    },
  }
  return { m, copies: movedCopies(copies) }
}

describe('old file names', () => {
  it('names: only the renamed file has one', () => {
    expect([oldName('retirement.json'), oldName('menu.json'), oldName('toString')]).toEqual(['budget.json', null, null])
    expect([isOldName('budget.json'), isOldName('retirement.json')]).toEqual([true, false])
  })
  it('device: the old copy is used, waiting changes included, until there is a new one', async () => {
    for (const account of ['', ' of me@example.com']) {
      const { m, copies } = device({ ['budget.json' + account]: kept('OLD', 4) })
      const name = 'retirement.json' + account
      expect(await copies.read(name)).toEqual(kept('OLD', 4))
      expect(await copies.update(name, () => null)).toEqual(kept('OLD', 4))
      expect(m.has(name)).toBe(false)
      await copies.update(name, (have) => kept((have?.text ?? '') + '+', (have?.rev ?? 0) + 1))
      expect(await copies.read(name)).toEqual(kept('OLD+', 5))
      expect(m.get('budget.json' + account)).toEqual(kept('OLD', 4))
    }
  })
  it('device: other files, and accounts with no old copy, are as they were', async () => {
    const { copies } = device({ 'menu.json': kept('MENU'), 'budget.json of a@example.com': kept('A') })
    expect(await copies.read('menu.json')).toEqual(kept('MENU'))
    expect(await copies.read('trip.json')).toBeNull()
    expect(await copies.read('retirement.json of b@example.com')).toBeNull()
  })
})
