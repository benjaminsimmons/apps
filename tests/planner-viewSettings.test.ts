import { describe, expect, it } from 'vitest'
import { setExtras, setMoveButtons, stampSettings } from '../src/planner/viewSettings.ts'
import { sampleData } from './planner-fixtures.ts'

describe('planner viewSettings', () => {
  it('both: each setting changes alone', () => {
    const d = setMoveButtons(setExtras(sampleData(), true), true)
    expect(d.settings).toMatchObject({ extras: true, moveButtons: true })
    expect(setExtras(d, false).settings).toMatchObject({ extras: false, moveButtons: true })
  })
  it('stamp: a change to the settings records when, and no change records nothing', () => {
    const d = sampleData()
    const now = new Date('2027-03-01T00:00:00.000Z')
    expect(stampSettings(d, setExtras(d, true), now).settings).toMatchObject({ extras: true, updatedAt: now.toISOString() })
    expect(stampSettings(d, d, now)).toBe(d)
  })
})
