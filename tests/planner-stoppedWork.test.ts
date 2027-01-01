// Work that stopped with no agent left, and Try again ("Build queue: when an agent uses up its tries at a build or fix, the task tells you and says what you can do").
import { describe, expect, it } from 'vitest'
import { stoppedWhy, stoppedWork, tryAgain } from '../src/planner/stoppedWork.ts'
import { mergeData } from '../src/planner/transfer.ts'
import { plainWaiting } from '../src/planner/plainWaiting.ts'
import { setDevAreas } from '../src/planner/codingSetting.ts'
import { setWork } from '../src/planner/workWrite.ts'
import { waitingItems } from '../src/planner/waitingNotice.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'
import { onTestTask, work } from './planner-work-fixtures.ts'

const AT = '2027-03-05T10:00:00.000Z'
const LATER = new Date('2027-03-05T12:00:00.000Z')
const check = (at = AT) => ({ name: 'stopped', passed: false, at, output: 'No agent is left.' })
const stuck = (extra = {}) => sampleTask('s', 'tasks', { title: 'Shed', work: work({ checks: [check()], ...extra }) })

describe('stoppedWork', () => {
  it('lists an open task with the check and why, and notifies for it', () => {
    const data = sampleData([stuck(), sampleTask('a', 'tasks')])
    expect(stoppedWork(data).map((s) => [s.task.id, s.why])).toEqual([['s', 'No agent is left.']])
    expect(waitingItems(data).map((i) => [i.label, i.title])).toEqual([['Stopped', 'Shed']])
  })
  it('leaves out a done task, and one that waits for an answer instead', () => {
    const waits = onTestTask()
    expect(stoppedWork(sampleData([{ ...stuck(), done: true }]))).toEqual([])
    expect(stoppedWhy({ ...waits, work: work({ ...waits.work, checks: [...(waits.work?.checks ?? []), check()] }) })).toBeUndefined()
  })
  it('tryAgain: stamps the time, so the task is no longer stopped until it stops again', () => {
    const after = tryAgain(sampleData([stuck()]), 's', LATER)
    expect(after.tasks[0].work?.triedAgainAt).toBe(LATER.toISOString())
    expect(after.tasks[0].updatedAt).toBe(LATER.toISOString())
    expect(stoppedWork(after)).toEqual([])
    expect(stoppedWhy(stuck({ triedAgainAt: AT, checks: [check('2027-03-05T13:00:00.000Z')] }))).toBe('No agent is left.')
  })
  it('tryAgain: works on a device whose clock is behind the runner\'s', () => {
    const after = tryAgain(sampleData([stuck()]), 's', new Date('2027-03-05T09:55:00.000Z'))
    expect(after.tasks[0].work?.triedAgainAt).toBe('2027-03-05T10:00:01.000Z')
    expect(stoppedWork(after)).toEqual([])
  })
  it('tryAgain: a press on a slow clock still wins the merge with the runner\'s later copy', () => {
    const theirs = sampleData([{ ...stuck(), updatedAt: '2027-03-05T10:00:05.000Z' }])
    const mine = tryAgain(theirs, 's', new Date('2027-03-05T09:55:00.000Z'))
    expect(stoppedWork(mergeData(mine, theirs))).toEqual([])
    expect(stoppedWork(mergeData(theirs, mine))).toEqual([])
  })
  it('a stopped task with the Waiting for you field set shows once, as stopped', () => {
    const data = sampleData([{ ...stuck(), waiting: 'build' }])
    expect(plainWaiting(data).build).toEqual([])
    expect(waitingItems(data)).toHaveLength(1)
  })
  it('a task outside the development areas says to tick its area too, as the runner leaves it alone', () => {
    expect(stoppedWork(setDevAreas(sampleData([stuck()]), [], LATER))[0].why).toMatch(/^No agent is left\. Its list is outside your development areas/)
  })
  it('tryAgain: a task whose change time cannot be read still gets its tries', () => {
    expect(stoppedWork(tryAgain(sampleData([{ ...stuck(), updatedAt: 'nonsense' }]), 's', LATER))).toEqual([])
  })
  it('tryAgain: a task that has not stopped is left as it was', () => {
    const data = sampleData([sampleTask('a', 'tasks', { work: work() })])
    expect(tryAgain(data, 'a', LATER)).toEqual(data)
  })
  it('a runner that read the task before Try again was pressed does not undo it, and cannot press it', () => {
    const after = tryAgain(sampleData([stuck()]), 's', LATER)
    expect(setWork(after, 's', stuck().work, LATER).tasks[0].work?.triedAgainAt).toBe(LATER.toISOString())
    expect(setWork(sampleData([stuck()]), 's', { ...stuck().work, triedAgainAt: AT }, LATER).tasks[0].work?.triedAgainAt).toBeUndefined()
  })
})
