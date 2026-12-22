import { describe, expect, it } from 'vitest'
import { IMAGE_LIMIT } from '../src/planner/taskImages.ts'
import { imageActions } from '../src/planner/imageActions.ts'
import type { Change } from '../src/planner/usePlanner.ts'
import type { PlannerData } from '../src/planner/types.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'

// "Planner: show Claude's screenshots on a task".
const NOW = new Date('2027-03-05T10:00:00Z')
const PNG = 'data:image/png;base64,'
const ofLength = (length: number, start = PNG) => start + 'A'.repeat(length - start.length)

describe('planner image actions', () => {
  it('action: attachImage runs one change through the actions and says whether it was made', () => {
    let data: PlannerData = sampleData([sampleTask('a', 'shop')])
    const run = (change: Change) => {
      try { data = change(data, NOW); return true } catch { return false }
    }
    const a = imageActions(run, () => 'i1')
    expect(a.attachImage('a', PNG + 'AAAA', 'Before')).toBe(true)
    expect(a.attachImage('a', ofLength(IMAGE_LIMIT + 1), 'Too big')).toBe(false)
    expect(data.tasks[0].attachments?.map((i) => i.caption)).toEqual(['Before'])
  })
})
