import { describe, expect, it } from 'vitest'
import { setExtras, setMoveButtons, stampSettings, mergeSettings } from '../src/planner/viewSettings.ts'
import { sampleData } from './planner-fixtures.ts'

describe('planner viewSettings', () => {
  it('both: each setting changes alone', () => {
    const d = setMoveButtons(setExtras(sampleData(), true), true)
    expect(d.settings).toMatchObject({ extras: true, moveButtons: true })
    expect(setExtras(d, false).settings).toMatchObject({ extras: false, moveButtons: true })
  })
  it('stamp: only the setting that changed records when, and no change records nothing', () => {
    const d = sampleData()
    const now = new Date('2027-03-01T00:00:00.000Z')
    expect(stampSettings(d, setExtras(d, true), now).settings.changed).toEqual({ extras: now.toISOString() })
    expect(stampSettings(d, d, now)).toBe(d)
    const same = setExtras(d, d.settings.extras)
    expect(stampSettings(d, same, now)).toBe(same)
  })
  it('merge-order: merging the same settings gives the same text, in whatever order they were set', () => {
    const now = new Date('2027-03-01T00:00:00.000Z')
    const a = stampSettings(sampleData(), setMoveButtons(setExtras(sampleData(), true), true), now).settings
    const stored = { changed: a.changed, moveButtons: true, extras: true }
    expect(JSON.stringify(mergeSettings(a, stored))).toBe(JSON.stringify(a))
  })
})
