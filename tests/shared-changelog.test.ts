import { describe, expect, it } from 'vitest'
import { CHANGE_FILTERS, CHANGE_FILTER_LABELS, currentVersions, LINE_NAMES, LINES, nextVersions, parseChangelog, releasesFor, RELEASES, versionParts, type Release } from '../src/shared/changelog.ts'

const T = (day: number, hour = 9) => '2027-01-0' + day + 'T0' + hour + ':00:00+10:00'
const release = (over: Record<string, unknown> = {}) => ({ edition: 'test', build: 10, time: T(4), versions: { menu: '1.0.0' }, changes: [{ app: 'menu', text: '  Made-up change.  ' }], ...over })
const sample = (): Release[] => [
  { edition: 'test', build: 14, time: T(3, 8), versions: { trip: '1.0.1' }, changes: [{ app: 'trip', text: 'Trip fix.' }] },
  { edition: 'test', build: 12, time: T(3, 7), versions: { menu: '1.1.0', platform: '1.1.0' }, changes: [{ app: 'menu', text: 'Menu change.' }, { app: 'platform', text: 'Every app.' }] },
  { edition: 'test', build: 9, time: T(2), versions: { exercise: '1.0.0' }, changes: [{ app: 'exercise', text: 'Exercise change.' }] },
  { edition: 'main', build: 5, time: T(1), versions: { planner: '1.0.0', menu: '1.0.0', trip: '1.0.0', platform: '1.0.0' }, changes: [{ app: 'planner', text: 'Main planner change.' }, { app: 'menu', text: 'Menu.' }, { app: 'trip', text: 'Trip.' }, { app: 'platform', text: 'Platform.' }] },
]
const order = (releases: unknown[]) => () => parseChangelog({ releases })

describe('shared changelog', () => {
  it('names', () => {
    expect(LINES).toEqual(['planner', 'builder', 'trip', 'menu', 'exercise', 'retirement', 'platform'])
    expect(LINE_NAMES.platform).toBe('Platform')
    expect(CHANGE_FILTERS).toEqual(['all', 'planner', 'builder', 'trip', 'menu', 'exercise', 'retirement', 'platform'])
    expect(CHANGE_FILTER_LABELS.all).toBe('All apps')
    expect(CHANGE_FILTER_LABELS.platform).toBe('Platform (all apps)')
  })
  it('parse', () => {
    expect(parseChangelog({ releases: [release()] })).toEqual([{ edition: 'test', build: 10, time: T(4), versions: { menu: '1.0.0' }, changes: [{ app: 'menu', text: 'Made-up change.' }] }])
    expect(() => parseChangelog({})).toThrow('Change log: releases is missing')
    const bad: [Record<string, unknown>, string][] = [
      [{ edition: 'beta' }, 'edition'], [{ build: 0 }, 'build'], [{ build: 2.5 }, 'build'], [{ time: '2027-01-04' }, 'time'], [{ time: '2027-13-45T99:99' }, 'time'],
      [{ versions: {} }, 'versions'], [{ versions: { menu: '1.0' } }, 'versions'], [{ versions: { garden: '1.0.0' } }, 'versions'],
      [{ changes: [{ app: 'trip', text: 'x' }] }, 'versions'],
      [{ changes: [] }, 'changes'], [{ changes: [{ app: 'all', text: 'x' }] }, 'app'], [{ changes: [{ app: 'menu', text: ' ' }] }, 'text'],
    ]
    for (const [over, what] of bad) expect(() => parseChangelog({ releases: [release({ time: T(5) }), release(over)] })).toThrow('Change log release 2: ' + what + ' is wrong')
  })
  it('a version goes up without a line of its own when a change also touched shared code', () => {
    const both = release({ versions: { menu: '1.0.0', platform: '1.0.0' } })
    expect(parseChangelog({ releases: [both] })[0].versions).toEqual({ menu: '1.0.0', platform: '1.0.0' })
  })
  it('steps', () => {
    expect(nextVersions('1.4.2')).toEqual(['1.4.3', '1.5.0', '2.0.0'])
    expect(nextVersions('1.27.0')).toEqual(['1.27.1', '1.28.0', '2.0.0'])
  })
  it('order', () => {
    expect(() => parseChangelog({ releases: sample() })).not.toThrow()
    expect(order([release({ versions: { menu: '1.1.0' } })])).toThrow('Change log release 1: menu 1.1.0 is not the next version')
    expect(order([release({ time: T(5), versions: { menu: '1.2.0' } }), release()])).toThrow('Change log release 1: menu 1.2.0 is not the next version')
    expect(order([release({ time: T(5), versions: { menu: '1.0.0' } }), release()])).toThrow('Change log release 1: menu 1.0.0 is not the next version')
    expect(order([release({ time: T(6), versions: { menu: '1.1.0' } }), release({ time: T(5), versions: { menu: '1.0.1' } }), release()])).not.toThrow()
    expect(order([release({ time: T(6), versions: { menu: '1.2.0' } }), release({ time: T(5), versions: { menu: '1.0.1' } }), release()])).toThrow('Change log release 1: menu 1.2.0 is not the next version')
    expect(order([release({ time: T(6), versions: { menu: '2.0.0' } }), release({ time: T(5), versions: { menu: '1.0.1' } }), release()])).not.toThrow()
    expect(order([release({ edition: 'main', time: T(6), versions: { menu: '1.0.1' } }), release({ time: T(5), versions: { menu: '1.0.1' } }), release()])).not.toThrow()
    expect(order([release({ edition: 'main', time: T(6), versions: { menu: '1.0.2' } }), release({ time: T(5), versions: { menu: '1.0.1' } }), release()])).toThrow('Change log release 1: menu 1.0.2 is not the next version')
  })
  it('edition', () => {
    expect(releasesFor(sample(), false, 'all').map((r) => r.build)).toEqual([5])
    expect(releasesFor(sample(), true, 'all').map((r) => r.build)).toEqual([14, 12, 9, 5])
  })
  it('filter', () => {
    expect(releasesFor(sample(), true, 'menu').map((r) => [r.build, r.changes.map((c) => c.app)])).toEqual([[12, ['menu', 'platform']], [5, ['menu', 'platform']]])
    expect(releasesFor(sample(), true, 'platform').map((r) => r.build)).toEqual([12, 5])
    expect(releasesFor(sample(), false, 'exercise').map((r) => r.build)).toEqual([5])
  })
  it('newest', () => {
    const input = sample().reverse()
    const copy = structuredClone(input)
    expect(releasesFor(input, true, 'all').map((r) => r.build)).toEqual([14, 12, 9, 5])
    expect(input).toEqual(copy)
  })
  it('current', () => {
    expect(currentVersions(sample(), true)).toEqual({ planner: '1.0.0', trip: '1.0.1', menu: '1.1.0', exercise: '1.0.0', platform: '1.1.0' })
    expect(currentVersions(sample(), false)).toEqual({ planner: '1.0.0', menu: '1.0.0', trip: '1.0.0', platform: '1.0.0' })
  })
  it('parts', () => {
    const v = { menu: '1.1.0', platform: '1.5.0' }
    expect(versionParts(v, 'menu')).toEqual(['Menu planner 1.1.0', 'Platform 1.5.0'])
    expect(versionParts(v, 'trip')).toEqual(['Platform 1.5.0'])
    expect(versionParts(v, '')).toEqual(['Platform 1.5.0'])
    expect(versionParts(v, 'platform')).toEqual(['Platform 1.5.0'])
    expect(versionParts({}, 'menu')).toEqual([])
  })
  it('file', () => {
    expect(RELEASES.length).toBeGreaterThan(0)
    const now = currentVersions(RELEASES, true)
    for (const line of LINES) expect(now[line], line).toMatch(/^\d+\.\d+\.\d+$/)
    const keys = RELEASES.map((r) => r.edition + r.build)
    expect(new Set(keys).size).toBe(keys.length)
  })
})
