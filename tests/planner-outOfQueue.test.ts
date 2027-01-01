// "App Builder: take one task out of the build queue without stopping the rest".
import { describe, expect, it } from 'vitest'
import { outOfQueue, takeOut, takenOut } from '../src/planner/outOfQueue.ts'
import { canStart, planTasksToStart, startWork } from '../src/planner/startWork.ts'
import { stoppedWork } from '../src/planner/stoppedWork.ts'
import { exportJson, mergeData, parseJson } from '../src/planner/transfer.ts'
import { workUnderWay } from '../src/planner/workUnderWay.ts'
import { setWork } from '../src/planner/workWrite.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'
import { step, work } from './planner-work-fixtures.ts'

const NOW = new Date('2027-03-05T12:00:00.000Z')
const LATER = new Date('2027-03-05T13:00:00.000Z')
const going = () => sampleTask('g', 'tasks', { title: 'Shed', focusId: 'p', work: work({ steps: [step('build', 'qwen')] }) })
const out = () => takeOut(sampleData([going()]), 'g', NOW)

describe('outOfQueue', () => {
  it('takes one task out: it leaves the work under way and is listed as taken out, with its steps kept', () => {
    const both = takeOut(sampleData([going(), { ...going(), id: 'h' }]), 'g', NOW)
    expect(workUnderWay(both).map((u) => u.task.id)).toEqual(['h'])
    expect(takenOut(both).map((t) => t.id)).toEqual(['g'])
    expect(both.tasks[0].work?.steps).toHaveLength(1)
  })
  it('Start work puts it back where it left off, but Start work on all leaves it out', () => {
    expect(canStart(out().tasks[0])).toBe(true)
    expect(planTasksToStart(out(), 'p')).toEqual([])
    const back = startWork(out(), ['g'], LATER)
    expect(outOfQueue(back.tasks[0])).toBe(false)
    expect(back.tasks[0].work?.steps).toHaveLength(1)
    expect(canStart(back.tasks[0])).toBe(false)
  })
  it('a stopped task that is taken out is no longer listed as stopped', () => {
    const stuck = { ...going(), work: work({ checks: [{ name: 'stopped', passed: false, at: '2027-03-05T10:00:00.000Z', output: 'x' }] }) }
    expect(stoppedWork(takeOut(sampleData([stuck]), 'g', NOW))).toEqual([])
  })
  it('a step the runner saves later, without knowing, does not put it back, whichever way round they merge', () => {
    const theirs = sampleData([{ ...going(), work: work({ steps: [step('build', 'qwen'), step('test', 'gemini')] }), updatedAt: LATER.toISOString() }])
    for (const merged of [mergeData(out(), theirs), mergeData(theirs, out())]) {
      expect(outOfQueue(merged.tasks[0])).toBe(true)
      expect(merged.tasks[0].work?.steps).toHaveLength(2)
    }
  })
  it('putting it back wins over the older press in an agent\'s copy', () => {
    const back = startWork(out(), ['g'], LATER)
    const copy = { ...out(), tasks: out().tasks.map((t) => ({ ...t, updatedAt: '2027-03-05T14:00:00.000Z' })) }
    expect(outOfQueue(mergeData(back, copy).tasks[0])).toBe(false)
  })
  it('a press on a device whose clock is behind still counts', () => {
    const back = startWork(out(), ['g'], new Date('2027-03-05T11:00:00.000Z'))
    expect(outOfQueue(mergeData(out(), back).tasks[0])).toBe(false)
  })
  it('an agent\'s work order neither takes a task out nor puts it back', () => {
    expect(outOfQueue(setWork(out(), 'g', going().work, LATER).tasks[0])).toBe(true)
    expect(outOfQueue(setWork(sampleData([going()]), 'g', out().tasks[0].work, LATER).tasks[0])).toBe(false)
  })
  it('is kept in the file, and a file without it, or with a broken one, opens', () => {
    expect(outOfQueue(parseJson(exportJson(out())).tasks[0])).toBe(true)
    const broken = JSON.parse(exportJson(out()))
    broken.tasks[0].work.queue = { out: 'yes' }
    expect(parseJson(JSON.stringify(broken)).tasks[0].work?.queue).toBeUndefined()
  })
  it('leaves a task with no work order as it was', () => {
    const data = sampleData([sampleTask('a', 'tasks')])
    expect(takeOut(data, 'a', NOW)).toEqual(data)
  })
})
