import { describe, expect, it } from 'vitest'
import { codingOn, setCoding } from '../src/planner/codingSetting.ts'
import { mergeSettings } from '../src/planner/viewSettings.ts'
import { copyOnly } from '../src/planner/agentCopies.ts'
import { parseJson, exportJson } from '../src/planner/transfer.ts'
import { sampleData, sampleTask, T0, T1 } from './planner-fixtures.ts'
import { reviewedTask } from './planner-work-fixtures.ts'

// "Planner: a setting that turns on coding with AI".
describe('planner codingSetting', () => {
  it('off: a new file has coding with AI off', () => {
    expect(codingOn(sampleData())).toBe(false)
    expect(codingOn(sampleData([sampleTask('a', 'tasks')]))).toBe(false)
  })
  it('work-order: a file that already has a work order has it on, unless it was turned off', () => {
    expect(codingOn(sampleData([reviewedTask()]))).toBe(true)
    expect(codingOn(sampleData([reviewedTask({ deleted: true })]))).toBe(false)
    expect(codingOn(setCoding(sampleData([reviewedTask()]), false, T1))).toBe(false)
  })
  it('set: turning it on or off saves the switch with its own change time, always later than the last', () => {
    const on = setCoding(sampleData(), true, T1)
    expect([codingOn(on), on.settings.codingWithAi, on.settings.changed?.codingWithAi]).toEqual([true, true, T1.toISOString()])
    const again = setCoding(on, false, T0)
    expect(again.settings.changed?.codingWithAi).toBe(new Date(T1.getTime() + 1).toISOString())
  })
  it('merge: the side that changed the switch last wins, and an older file opens with it as before', () => {
    const on = setCoding(sampleData(), true, T1).settings
    const off = setCoding(sampleData(), false, T0).settings
    expect(mergeSettings(off, on).codingWithAi).toBe(true)
    expect(mergeSettings(on, off).codingWithAi).toBe(true)
    expect(codingOn(parseJson(exportJson(setCoding(sampleData(), true, T1))))).toBe(true)
  })
  it('copy: an agent\'s copy never carries the switch', () => {
    expect('codingWithAi' in copyOnly(setCoding(sampleData(), true, T1)).settings).toBe(false)
  })
})
