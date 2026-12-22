import { describe, expect, it } from 'vitest'
import { cardsNeedApproval, stage } from '../src/planner/stage.ts'
import { parseJson, exportJson } from '../src/planner/transfer.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'
import { decision, doc, reviewedTask, step, work } from './planner-work-fixtures.ts'

const review = doc('build review', 1, 'Line one\nLine two', 'gemini')

describe('planner stage', () => {
  it('no-work: a task with no work order has no stage', () => {
    expect(stage(sampleTask('a', 'tasks'))).toBeNull()
  })
  it('order: cards, build, test by another agent, review, then waiting for Ben', () => {
    const t = (w: ReturnType<typeof work>) => stage(sampleTask('a', 'tasks', { work: w }))
    expect(t(work({ roles: { cards: 'gemini' } }))).toBe('cards')
    expect(t(work())).toBe('build')
    expect(t(work({ steps: [step('build', 'qwen', 'failed')] }))).toBe('build')
    expect(t(work({ steps: [step('build', 'qwen'), step('test', 'qwen')] }))).toBe('test')
    expect(t(work({ steps: [step('build', 'qwen'), step('test', 'claude')] }))).toBe('review')
    expect(stage(reviewedTask())).toBe('waiting for Ben')
  })
  it('cards-first: a work order with a cards agent named stays at cards until a cards document exists ("Build queue: a work order with a cards agent runs the cards step first")', () => {
    const t = (w: ReturnType<typeof work>) => stage(sampleTask('a', 'tasks', { work: w }))
    expect(t(work({ roles: { cards: 'claude', build: 'qwen' } }))).toBe('cards')
    expect(t(work({ roles: { cards: 'claude' }, steps: [step('build', 'qwen')] }))).toBe('cards')
    expect(t(work({ roles: { cards: 'claude' }, documents: [doc('cards', 1, 'The cards', 'claude')] }))).toBe('build')
    expect(t(work({ roles: { cards: '' } }))).toBe('build')
    expect(t(work({ roles: { build: 'qwen' } }))).toBe('build')
  })
  it('decisions-only: the same work order moves on with Ben\'s decisions alone, and a stage written on the task is ignored', () => {
    const stored = { stage: 'approved' } as object
    const task = reviewedTask(stored)
    expect(stage(task)).toBe('waiting for Ben')
    expect(stage({ ...task, decisions: [decision(review, 'send back')] })).toBe('sent back')
    expect(stage({ ...task, decisions: [decision(review, 'approve')] })).toBe('approved')
    expect(stage({ ...task, decisions: [decision(review, 'drop')] })).toBe('dropped')
    const released = { ...task, work: { ...task.work!, checks: [{ name: 'released', passed: true, at: 'x' }] } }
    expect(stage(released)).toBe('waiting for Ben')
    expect(stage({ ...released, decisions: [decision(review, 'approve')] })).toBe('released')
  })
  it('new-round: a new round of the build review waits for Ben again, even after the last one was answered', () => {
    const task = reviewedTask({ decisions: [decision(review, 'send back')] })
    const next = { ...task, work: { ...task.work!, documents: [...task.work!.documents, doc('build review', 2, 'Fixed', 'gemini')] } }
    expect(stage(next)).toBe('waiting for Ben')
  })
  it('cards-approval: cards need approval when Gemini wrote them or the task changes saved data', () => {
    expect(cardsNeedApproval(sampleTask('a', 'tasks', { work: work({ documents: [doc('cards', 1, 'c', 'gemini')] }) }))).toBe(true)
    expect(cardsNeedApproval(sampleTask('a', 'tasks', { work: work({ touchesSavedData: true }) }))).toBe(true)
    expect(cardsNeedApproval(sampleTask('a', 'tasks', { work: work({ documents: [doc('cards', 1, 'c', 'claude')] }) }))).toBe(false)
    const cards = doc('cards', 1, 'c', 'gemini')
    const t = sampleTask('a', 'tasks', { work: work({ documents: [cards] }), decisions: [decision(cards, 'approve')] })
    expect(stage(t)).toBe('build')
  })
  it('saved: the work order and decisions come back from the saved file', () => {
    const task = reviewedTask({ decisions: [decision(review, 'approve')] })
    const back = parseJson(exportJson(sampleData([task]))).tasks[0]
    expect([back.work, back.decisions]).toEqual([task.work, task.decisions])
    expect(stage(back)).toBe('approved')
  })
})
