import { describe, expect, it } from 'vitest'
import { parseChangelog, releaseDay, releasesFor, RELEASES, type Release } from '../src/shared/changelog.ts'

const good = (over: Record<string, unknown> = {}) => ({ edition: 'test', version: 10, date: '2027-01-04', changes: [{ app: 'menu', text: '  Made-up change.  ' }], ...over })
const sample = (): Release[] => [
  { edition: 'main', version: 5, date: '2027-01-01', changes: [{ app: 'planner', text: 'Main planner change.' }] },
  { edition: 'test', version: 12, date: '2027-01-03', changes: [{ app: 'menu', text: 'Menu change.' }, { app: 'all', text: 'Every app.' }] },
  { edition: 'test', version: 14, date: '2027-01-03', changes: [{ app: 'trip', text: 'Trip change.' }] },
  { edition: 'test', version: 9, date: '2027-01-02', changes: [{ app: 'exercise', text: 'Exercise change.' }] },
]

describe('shared changelog', () => {
  it('parse', () => {
    expect(parseChangelog({ releases: [good()] })).toEqual([{ edition: 'test', version: 10, date: '2027-01-04', changes: [{ app: 'menu', text: 'Made-up change.' }] }])
    expect(() => parseChangelog({})).toThrow('Change log: releases is missing')
    expect(() => parseChangelog(null)).toThrow('Change log: releases is missing')
    const bad: [Record<string, unknown>, string][] = [
      [{ edition: 'beta' }, 'edition'], [{ version: 0 }, 'version'], [{ version: 2.5 }, 'version'], [{ version: '10' }, 'version'],
      [{ date: '13/12/2026' }, 'date'], [{ changes: [] }, 'changes'], [{ changes: [{ app: 'garden', text: 'x' }] }, 'app'],
      [{ changes: [{ app: 'menu', text: '   ' }] }, 'text'], [{ changes: ['text'] }, 'app'],
    ]
    for (const [over, what] of bad) expect(() => parseChangelog({ releases: [good(), good(over)] })).toThrow('Change log release 2: ' + what + ' is wrong')
    expect(() => parseChangelog({ releases: [good(), 'x'] })).toThrow('Change log release 2: the release is wrong')
  })
  it('edition', () => {
    expect(releasesFor(sample(), false, 'all').map((r) => r.version)).toEqual([5])
    expect(releasesFor(sample(), true, 'all').map((r) => r.version)).toEqual([14, 12, 9, 5])
  })
  it('app', () => {
    const menu = releasesFor(sample(), true, 'menu')
    expect(menu.map((r) => r.version)).toEqual([12])
    expect(menu[0].changes.map((c) => c.text)).toEqual(['Menu change.', 'Every app.'])
    expect(releasesFor(sample(), true, 'trip').map((r) => [r.version, r.changes.map((c) => c.app)])).toEqual([[14, ['trip']], [12, ['all']]])
    expect(releasesFor(sample(), false, 'menu')).toEqual([])
  })
  it('order', () => {
    const input = sample()
    const copy = structuredClone(input)
    releasesFor(input, true, 'menu')
    expect(input).toEqual(copy)
  })
  it('day', () => {
    expect(releaseDay('2026-12-13')).toBe('Sun 13 Dec 2026')
    expect(releaseDay('2027-01-04')).toBe('Mon 4 Jan 2027')
  })
  it('file', () => {
    expect(RELEASES.length).toBeGreaterThan(0)
    expect(RELEASES.some((r) => r.edition === 'main')).toBe(true)
    const keys = RELEASES.map((r) => r.edition + r.version)
    expect(new Set(keys).size).toBe(keys.length)
  })
})
