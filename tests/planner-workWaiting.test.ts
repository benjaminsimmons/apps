import { describe, expect, it } from 'vitest'
import { decide, SAY_WHAT, toDecide, workWaiting } from '../src/planner/workWaiting.ts'
import { fingerprint } from '../src/planner/decisions.ts'
import { stage } from '../src/planner/stage.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'
import { decision, doc, onTestTask, reviewedTask, work } from './planner-work-fixtures.ts'

const NOW = new Date('2027-03-06T09:00:00.000Z')
const cards = doc('cards', 1, 'Card one', 'gemini')
const cardsTask = () => sampleTask('c', 'tasks', { title: 'Gemini wrote cards', work: work({ documents: [cards] }) })

describe('planner work waiting for Ben ("Planner: approve or send back from Waiting for Ben")', () => {
  it('to-decide: a build review waiting for Ben, or cards Gemini wrote; nothing once answered or with nothing to answer', () => {
    expect(toDecide(reviewedTask())?.type).toBe('build review')
    expect(toDecide(cardsTask())).toEqual(cards)
    expect(toDecide(sampleTask('a', 'tasks', { work: work() }))).toBeUndefined()
    expect(toDecide(reviewedTask({ decisions: [decision(reviewedTask().work!.documents[0], 'approve')] }))).toBeUndefined()
    expect(toDecide({ ...cardsTask(), decisions: [decision(cards, 'send back')] })).toBeUndefined()
  })
  it('list: the open tasks waiting, in Planner\'s order, without done or deleted ones', () => {
    const d = sampleData([onTestTask(), { ...cardsTask() }, { ...onTestTask(), id: 'done', done: true }, { ...onTestTask(), id: 'gone', deleted: true }])
    expect(workWaiting(d).map((w) => [w.task.id, w.doc.type])).toEqual([['w', 'build review'], ['c', 'cards']])
  })
  it('on-test ("Planner: tell me a build is ready only once it is on the test site, and still ship one I approve early"): a reviewed build waits for Ben only once it is on the test site; cards wait at once', () => {
    expect(workWaiting(sampleData([reviewedTask(), cardsTask()])).map((w) => w.task.id)).toEqual(['c'])
    expect(workWaiting(sampleData([onTestTask()])).map((w) => w.doc.type)).toEqual(['build review'])
  })
  it('approve: Approve records a decision on the latest round, tied to its text, and the stage moves on', () => {
    const after = decide(sampleData([reviewedTask()]), 'w', 'build review', 'approve', [], NOW)
    const t = after.tasks[0]
    expect(t.decisions).toEqual([{ documentType: 'build review', round: 1, answer: 'approve', fingerprint: fingerprint('Line one\nLine two'), at: NOW.toISOString() }])
    expect([stage(t), t.updatedAt, workWaiting(after)]).toEqual(['approved', NOW.toISOString(), []])
  })
  it('send-back: Send back records the comment, trimmed, and needs one that is not blank', () => {
    const t = decide(sampleData([reviewedTask()]), 'w', 'build review', 'send back', [{ line: 0, text: '', comment: '  Shorter please ' }], NOW).tasks[0]
    expect([t.decisions?.[0].answer, t.decisions?.[0].comments, stage(t)]).toEqual(['send back', [{ line: 0, text: '', comment: 'Shorter please' }], 'sent back'])
    expect(() => decide(sampleData([reviewedTask()]), 'w', 'build review', 'send back', [{ line: 0, text: '', comment: ' ' }], NOW)).toThrow(SAY_WHAT)
  })
  it('missing: a task or document that is not there leaves the data as it was', () => {
    const d = sampleData([reviewedTask()])
    expect(decide(d, 'nope', 'build review', 'approve', [], NOW)).toBe(d)
    expect(decide(d, 'w', 'plan', 'approve', [], NOW)).toBe(d)
  })
})
