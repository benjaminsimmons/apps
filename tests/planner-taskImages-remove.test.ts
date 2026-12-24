import { describe, expect, it } from 'vitest'
import { withoutImage } from '../src/planner/taskImages.ts'
import { exportJson, mergeData, parseJson } from '../src/planner/transfer.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'

// "Planner: an Add image button in Task details that shrinks the image to fit", round 2: Ben asked for a Remove button
// whose removal stays after Refresh and on his other devices.
const ADDED = '2027-03-05T09:00:00.000Z'
const NOW = new Date('2027-03-05T10:00:00Z')
const PNG = 'data:image/png;base64,'
const before = { id: 'i1', kind: 'image' as const, data: PNG + 'AAAA', caption: 'Before', at: ADDED }
const after = { id: 'i2', kind: 'image' as const, data: PNG + 'BBBB', caption: '', at: ADDED }
const withImages = () => sampleData([
  sampleTask('a', 'shop', { title: 'Fix the menu', attachments: [before, after], updatedAt: ADDED }),
  sampleTask('b', 'shop', { title: 'Buy eggs', attachments: [before], updatedAt: ADDED }),
])

describe('removing an image from a task', () => {
  it('remove-image: only that image goes from that task, and the task is changed now', () => {
    const data = withImages()
    const result = withoutImage(data, 'a', 'i1', NOW)
    expect(result.tasks[0].attachments).toEqual([after])
    expect(result.tasks[0].updatedAt).toBe(NOW.toISOString())
    expect(result.tasks[1]).toBe(data.tasks[1])
    expect(data.tasks[0].attachments).toEqual([before, after])
  })

  it('remove-last: when the last image goes the task has no attachments left', () => {
    const one = withoutImage(withImages(), 'b', 'i1', NOW)
    expect(one.tasks[1]).not.toHaveProperty('attachments')
    expect(one.tasks[1].updatedAt).toBe(NOW.toISOString())
  })

  it('remove-nothing: no such task, a deleted task, or no such image changes nothing', () => {
    const data = withImages()
    expect(withoutImage(data, 'x', 'i1', NOW)).toBe(data)
    expect(withoutImage(data, 'a', 'nope', NOW)).toBe(data)
    const gone = { ...data, tasks: data.tasks.map((t) => ({ ...t, deleted: true })) }
    expect(withoutImage(gone, 'a', 'i1', NOW)).toBe(gone)
  })

  it('remove-stays: after saving and reading the file again, and merging in an older copy that still has it, the image stays removed', () => {
    const older = withImages()
    const saved = parseJson(exportJson(withoutImage(older, 'a', 'i1', NOW)))
    expect(saved.tasks[0].attachments).toEqual([after])
    expect(mergeData(saved, older).tasks.find((t) => t.id === 'a')?.attachments).toEqual([after])
    expect(mergeData(older, saved).tasks.find((t) => t.id === 'a')?.attachments).toEqual([after])
  })
})
