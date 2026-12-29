import { describe, expect, it } from 'vitest'
import type { TextStore } from '../src/shared/storage.ts'
import { clearName } from '../src/shared/sharingDrive.ts'
import type { PlannerData, Task } from '../src/planner/types.ts'
import { approved, fingerprint } from '../src/planner/decisions.ts'
import { carryFinished, finishedFile, keepFinished, moveDocuments, nothingTried, TASKS_A_PASS, withFinished } from '../src/planner/finishedWork.ts'
import { stage } from '../src/planner/stage.ts'
import { exportJson, mergeData, parseJson } from '../src/planner/transfer.ts'
import { setWork } from '../src/planner/workWrite.ts'
import { sampleData } from './planner-fixtures.ts'
import { decision, doc, reviewedTask } from './planner-work-fixtures.ts'

const FINISHED_FILE = finishedFile('w')
const DONE = '2027-03-06T10:00:00.000Z'
const NOW = new Date('2027-03-08T10:00:00.000Z')
const brief = doc('cards', 1, '# Brief\n' + 'Build it. '.repeat(50))
const review = doc('build review', 1, 'Line one\nLine two', 'gemini')
const finished = (extra: Partial<Task> = {}): Task => {
  const t = reviewedTask()
  return { ...t, done: true, completedAt: DONE, updatedAt: DONE, work: { ...t.work!, documents: [brief, review] }, decisions: [decision(brief, 'approve'), decision(review, 'approve')], ...extra }
}
const memory = (files: Record<string, string> = {}) => {
  const writes: string[] = []
  const store: TextStore = { kind: 'folder', label: 'x', read: async (n) => files[n] ?? null, write: async (n, t) => { writes.push(n); files[n] = t } }
  return { store, files, writes }
}
/** Two passes a minute apart, as the page makes them. */
const settle = async (store: TextStore, data: PlannerData): Promise<PlannerData> => {
  let now = data
  for (let i = 0; i < 2; i++) now = moveDocuments(now, await keepFinished(store, now, NOW), NOW)
  return now
}

describe('finished work ("Planner: keep finished work orders\' documents outside the main Planner file")', () => {
  it('copies first: the first pass only writes the new file, and the second empties the documents', async () => {
    const { store, files, writes } = memory()
    const data = sampleData([finished()])
    expect(moveDocuments(data, await keepFinished(store, data, NOW), NOW)).toBe(data)
    expect(writes).toEqual([FINISHED_FILE])
    expect(JSON.parse(files[FINISHED_FILE]).documents.map((d: { body: string }) => d.body)).toEqual([brief.body, review.body])
    const next = moveDocuments(data, await keepFinished(store, data, NOW), NOW)
    expect(next.tasks[0].work!.documents).toEqual([
      { ...brief, body: '', moved: { fingerprint: fingerprint(brief.body), name: 'Brief', taskId: 'w' } },
      { ...review, body: '', moved: { fingerprint: fingerprint(review.body), name: 'Build review', taskId: 'w' } }])
    expect(writes).toEqual([FINISHED_FILE])
    expect(exportJson(next)).not.toContain('Build it.')
  })
  it('settles: once moved, nothing is read, written or changed again', async () => {
    const { store } = memory()
    const next = await settle(store, sampleData([finished()]))
    const silent: TextStore = { ...store, read: () => { throw new Error('read') }, write: () => { throw new Error('written') } }
    expect(moveDocuments(next, await keepFinished(silent, next, NOW), NOW)).toBe(next)
  })
  it('answers: approvals and the stage hold with the text moved, and after the file is saved and opened', async () => {
    const before = finished()
    const next = parseJson(exportJson(await settle(memory().store, sampleData([before])))).tasks[0]
    expect([approved(next, 'cards'), approved(next, 'build review'), stage(next)]).toEqual([true, true, stage(before)])
  })
  it('older copies: an agent\'s copy from before the move does not bring the text back; a later change there does, and it moves again', async () => {
    const { store, files } = memory()
    const old = sampleData([finished()])
    const next = await settle(store, old)
    expect(mergeData(next, old).tasks[0]).toEqual(next.tasks[0])
    expect(mergeData(old, next).tasks[0]).toEqual(next.tasks[0])
    const later = sampleData([finished({ notes: 'Checked', updatedAt: '2027-03-07T10:00:00.000Z' })])
    const again = await settle(store, mergeData(next, later))
    expect(again.tasks[0].notes).toBe('Checked')
    expect(again.tasks[0].work!.documents.map((d) => d.body)).toEqual(['', ''])
    expect(JSON.parse(files[FINISHED_FILE]).documents).toHaveLength(2)
  })
  it('waits: open, deleted and just finished tasks keep their documents', async () => {
    const { store, writes } = memory()
    const data = sampleData([finished({ id: 'a', done: false, completedAt: null }), finished({ id: 'b', deleted: true }), finished({ id: 'c', completedAt: '2027-03-08T09:00:00.000Z' })])
    expect(await settle(store, data)).toBe(data)
    expect(writes).toEqual([])
  })
  it('opened again: the task gets its text back, so the agents can read it', async () => {
    const { store } = memory()
    const next = await settle(store, sampleData([finished()]))
    const open = { ...next, tasks: [{ ...next.tasks[0], done: false, completedAt: null }] }
    const back = moveDocuments(open, await keepFinished(store, open, NOW), NOW)
    expect(back.tasks[0].work!.documents).toEqual([brief, review])
    expect(back.tasks[0].updatedAt > open.tasks[0].updatedAt).toBe(true)
  })
  it('older version: a document an older Planner saved without its note is found again', async () => {
    const { store } = memory()
    const next = await settle(store, sampleData([finished()]))
    const work = next.tasks[0].work!
    const stripped = { ...next, tasks: [{ ...next.tasks[0], work: { ...work, documents: work.documents.map((d) => ({ ...d, moved: undefined })) } }] }
    expect((await settle(store, stripped)).tasks[0].work!.documents).toEqual(work.documents)
  })
  it('unreadable: a damaged file is never written over, nothing is emptied, and other tasks still move', async () => {
    for (const text of ['{ not json', '{"version":2,"documents":[]}', '{"version":1,"documents":[{"type":"cards"}]}']) {
      const { store, writes } = memory({ [FINISHED_FILE]: text })
      const next = await settle(store, sampleData([finished(), finished({ id: 'x' })]))
      expect(next.tasks.map((t) => t.work!.documents[0].body)).toEqual([brief.body, ''])
      expect(writes).toEqual([finishedFile('x')])
    }
  })
  it('late file: a task opened again is tried until its file arrives on this device', async () => {
    const { store, files } = memory()
    const next = await settle(store, sampleData([finished()]))
    const open = { ...next, tasks: [{ ...next.tasks[0], done: false, completedAt: null }] }
    const other = memory()
    const tried = nothingTried()
    expect(moveDocuments(open, await keepFinished(other.store, open, NOW, tried), NOW)).toBe(open)
    Object.assign(other.files, files)
    expect(moveDocuments(open, await keepFinished(other.store, open, NOW, tried), NOW).tasks[0].work!.documents).toEqual([brief, review])
  })
  it('two devices: a late write from another device of a different task cannot lose this one\'s text', async () => {
    const { store, files } = memory()
    const next = await settle(store, sampleData([finished()]))
    const late = memory()   // a device that never saw this task's file
    await settle(late.store, sampleData([finished({ id: 'x' })]))
    Object.assign(files, late.files)
    expect((await withFinished(store, next)).data.tasks[0].work!.documents).toEqual([brief, review])
  })
  it('backup: it holds the text again, with every time unchanged; it says how many documents it could not read', async () => {
    const { store } = memory()
    const next = await settle(store, sampleData([finished()]))
    const full = await withFinished(store, next)
    expect(full).toEqual({ data: { ...next, tasks: [{ ...next.tasks[0], work: { ...next.tasks[0].work!, documents: [brief, review] } }] }, missing: 0 })
    expect((await withFinished(memory().store, next)).missing).toBe(2)
    const offline: TextStore = { ...store, read: async () => { throw new Error('offline') } }
    expect((await withFinished(offline, next)).missing).toBe(2)
  })
  it('copied task: a copy made before the text came back still finds it, in the file of the task it came from', async () => {
    const { store } = memory()
    const next = await settle(store, sampleData([finished()]))
    const copy = { ...next, tasks: [{ ...next.tasks[0], id: 'copy', done: false, completedAt: null }] }
    expect(moveDocuments(copy, await keepFinished(store, copy, NOW), NOW).tasks[0].work!.documents).toEqual([brief, review])
  })
  it('another place: the files are copied there, and a place that cannot be read is tried again', async () => {
    const { store } = memory()
    const next = await settle(store, sampleData([finished()]))
    const to = memory()
    expect(await carryFinished({ ...store, read: async () => { throw new Error('offline') } }, to.store, next)).toBe(false)
    expect(await carryFinished(store, to.store, next)).toBe(true)
    expect((await withFinished(to.store, next)).missing).toBe(0)
  })
  it('times written another way: the move still wins the merge, so it is saved once', async () => {
    for (const updatedAt of ['2027-03-06T10:00:00Z', '2027-03-06T20:00:00+10:00']) {
      const { store } = memory()
      const old = sampleData([finished({ updatedAt })])
      const next = await settle(store, old)
      expect(next.tasks[0].work!.documents[0].body).toBe('')
      expect(mergeData(old, next).tasks[0]).toEqual(next.tasks[0])
    }
  })
  it('turns: many tasks move a few at a time, and one with no text anywhere is not read for ever', async () => {
    const { store, writes } = memory()
    const many = sampleData(Array.from({ length: TASKS_A_PASS + 3 }, (_, i) => finished({ id: 't' + i })))
    const tried = nothingTried()
    await keepFinished(store, many, NOW, tried)
    expect(writes).toHaveLength(TASKS_A_PASS)
    await keepFinished(store, many, NOW, tried)
    expect(new Set(writes).size).toBe(TASKS_A_PASS + 3)
    let reads = 0
    const empty: TextStore = { ...memory().store, read: async () => { reads++; return null } }
    const blank = sampleData([finished({ work: { ...finished().work!, documents: [{ ...brief, body: '' }] } })])
    for (let i = 0; i < 4; i++) await keepFinished(empty, blank, NOW, tried)
    expect(reads).toBe(1)
  })
  it('runner: a work order written back with a check added keeps its moved documents', async () => {
    const next = await settle(memory().store, sampleData([finished()]))
    const work = next.tasks[0].work!
    const written = setWork(next, 'w', { ...work, checks: [...work.checks, { name: 'on main', passed: true, at: DONE }] }, NOW)
    expect(written.tasks[0].work!.documents).toEqual(work.documents)
  })
  it('runner: a write that crosses the move, either way, is accepted and leaves the documents as Planner has them; changed text is still refused', async () => {
    const before = sampleData([finished()])
    const after = await settle(memory().store, before)
    const [full, empty] = [before.tasks[0].work!, after.tasks[0].work!]
    expect(setWork(after, 'w', full, NOW).tasks[0].work!.documents).toEqual(empty.documents)
    expect(setWork(before, 'w', empty, NOW).tasks[0].work!.documents).toEqual(full.documents)
    expect(() => setWork(after, 'w', { ...full, documents: [{ ...brief, body: 'Other' }, review] }, NOW)).toThrow('never changed')
  })
  it('Drive: the file gets the person\'s address in front, as the others do', () => {
    expect(clearName('a@b.com', FINISHED_FILE)).toBe('a@b.com-planner-finished-work-w.json')
  })
})
