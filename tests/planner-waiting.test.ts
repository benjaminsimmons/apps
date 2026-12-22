import { describe, expect, it } from 'vitest'
import { approve, askForChanges, waitingTasks, waitingText } from '../src/planner/waiting.ts'
import { editTask } from '../src/planner/tasks.ts'
import { exportJson, parseJson } from '../src/planner/transfer.ts'
import { sampleData, sampleTask, T1 } from './planner-fixtures.ts'

const now = new Date('2027-03-05T10:00:00')
const start = () => sampleData([
  sampleTask('a', 'shop', { title: 'Plan the shed', waiting: 'plan', notes: 'Pine or cedar' }), sampleTask('b', 'tasks', { title: 'Build the shed', waiting: 'build' }),
  sampleTask('c', 'tasks', { title: 'Old plan', waiting: 'plan', done: true }), sampleTask('d', 'tasks', { title: 'Paint' }),
])

describe('planner waiting for Ben', () => {
  it('groups: the open tasks waiting, as plans to approve and builds to check, with their names', () => {
    const d = start()
    const { plan, build } = waitingTasks(d)
    expect([plan.map((t) => t.title), build.map((t) => t.title)]).toEqual([['Plan the shed'], ['Build the shed']])
    expect(d.tasks.map(waitingText)).toEqual(['Plan to approve', 'Build to check', 'Plan to approve', ''])
  })
  it('save: the field is set with editTask, null takes it off, and any other value is refused', () => {
    const set = editTask(start(), 'd', { waiting: 'build' }, T1)
    expect([set.tasks[3].waiting, set.tasks[3].updatedAt]).toEqual(['build', T1.toISOString()])
    expect('waiting' in editTask(set, 'd', { waiting: null }, T1).tasks[3]).toBe(false)
    expect(() => editTask(start(), 'd', { waiting: 'soon' as never }, T1)).toThrow('Choose what is waiting')
  })
  it('approve: nothing is waiting any more and the notes are unchanged', () => {
    const t = approve(start(), 'a', now).tasks[0]
    expect(['waiting' in t, t.notes]).toEqual([false, 'Pine or cedar'])
  })
  it('ask-for-changes: nothing is waiting, and the notes gain a line dated today saying what to change', () => {
    const d = askForChanges(start(), 'a', '  Use cedar,\nnot pine ', now)
    expect(['waiting' in d.tasks[0], d.tasks[0].notes]).toEqual([false, 'Pine or cedar\n2027-03-05: Changes asked for: Use cedar, not pine'])
    expect(askForChanges(start(), 'b', '', now).tasks[1].notes).toBe('2027-03-05: Changes asked for.')
    expect(askForChanges(start(), 'gone', 'x', now)).toEqual(start())
    const full = editTask(start(), 'a', { notes: 'x'.repeat(4990) }, T1)
    expect(() => askForChanges(full, 'a', 'more', now)).toThrow('over 5,000 characters')
  })
  it('file: the field is kept in a backup, and a value Planner does not know is dropped', () => {
    expect(parseJson(exportJson(start())).tasks[1].waiting).toBe('build')
    const raw = JSON.parse(exportJson(start()))
    raw.tasks[0].waiting = 'maybe'
    expect('waiting' in parseJson(JSON.stringify(raw)).tasks[0]).toBe(false)
  })
})
