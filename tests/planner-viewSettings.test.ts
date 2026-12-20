import { describe, expect, it } from 'vitest'
import { setExtras, setMoveButtons } from '../src/planner/viewSettings.ts'
import { sampleData } from './planner-fixtures.ts'

describe('planner viewSettings', () => {
  it('both: each setting changes alone', () => {
    const d = setMoveButtons(setExtras(sampleData(), true), true)
    expect(d.settings).toMatchObject({ extras: true, moveButtons: true })
    expect(setExtras(d, false).settings).toMatchObject({ extras: false, moveButtons: true })
  })
})
