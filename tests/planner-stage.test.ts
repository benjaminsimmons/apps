import { describe, expect, it } from 'vitest'
import { cardsNeedApproval, stage } from '../src/planner/stage.ts'
import { parseJson, exportJson } from '../src/planner/transfer.ts'
import type { Decision } from '../src/planner/workTypes.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'
import { decision, doc, reviewedTask, step, work } from './planner-work-fixtures.ts'

const review = doc('build review', 1, 'Line one\nLine two', 'gemini')
const stageOf = (w: ReturnType<typeof work>, decisions: Decision[] = []) => stage(sampleTask('a', 'tasks', { work: w, decisions }))

// A task like the Exercise one stuck on 2026-12-23: cards written, then Qwen and Claude both handed the build off.
const cards1 = doc('cards', 1, 'The cards', 'claude')
const cards2 = doc('cards', 2, 'The cards, round two', 'claude')
const stuck = work({
  roles: { cards: 'claude', build: 'qwen' },
  documents: [cards1],
  steps: [step('cards', 'claude'), step('build', 'qwen', 'handed off'), step('build', 'claude', 'handed off')],
})

describe('planner stage', () => {
  it('no-work: a task with no work order has no stage', () => {
    expect(stage(sampleTask('a', 'tasks'))).toBeNull()
  })
  it('order: cards, build, test by another agent, review, then waiting for Ben', () => {
    expect(stageOf(work({ roles: { cards: 'gemini' } }))).toBe('cards')
    expect(stageOf(work())).toBe('build')
    expect(stageOf(work({ steps: [step('build', 'qwen', 'failed')] }))).toBe('build')
    expect(stageOf(work({ steps: [step('build', 'qwen'), step('test', 'qwen')] }))).toBe('test')
    expect(stageOf(work({ steps: [step('build', 'qwen'), step('test', 'claude')] }))).toBe('review')
    expect(stage(reviewedTask())).toBe('waiting for Ben')
  })
  it('cards-first: a work order with a cards agent named stays at cards until a cards document exists ("Build queue: a work order with a cards agent runs the cards step first")', () => {
    expect(stageOf(work({ roles: { cards: 'claude', build: 'qwen' } }))).toBe('cards')
    expect(stageOf(work({ roles: { cards: 'claude' }, steps: [step('build', 'qwen')] }))).toBe('cards')
    expect(stageOf(work({ roles: { cards: 'claude' }, documents: [doc('cards', 1, 'The cards', 'claude')] }))).toBe('build')
    expect(stageOf(work({ roles: { cards: '' } }))).toBe('build')
    expect(stageOf(work({ roles: { build: 'qwen' } }))).toBe('build')
  })
  it('cards-sent-back: cards Ben sent back are at cards, even cards that needed no approval on a task stuck at build ("Build queue: new cards give the builders fresh tries")', () => {
    expect(stageOf(stuck)).toBe('build')
    expect(stageOf(stuck, [decision(cards1, 'send back')])).toBe('cards')
    const rewritten = work({ ...stuck, documents: [cards1, cards2], steps: [...stuck.steps, step('cards', 'claude')] })
    expect(stageOf(rewritten, [decision(cards1, 'send back')])).toBe('build')
    const thenApproved = [decision(cards1, 'send back', undefined, { at: '2027-03-05T09:00:00.000Z' }), decision(cards1, 'approve')]
    expect(stageOf(stuck, thenApproved)).toBe('build')
    const byGemini = doc('cards', 1, 'Gemini cards', 'gemini')
    expect(stageOf(work({ documents: [byGemini] }), [decision(byGemini, 'send back')])).toBe('cards')
  })
  it('fresh-start: the builds and tests before a new cards round no longer count ("Build queue: new cards give the builders fresh tries")', () => {
    const built = work({
      roles: { cards: 'claude' },
      documents: [cards1, cards2],
      steps: [step('cards', 'claude'), step('build', 'qwen'), step('test', 'gemini'), step('cards', 'claude')],
    })
    expect(stageOf(built)).toBe('build')
    const rebuilt = work({ ...built, steps: [...built.steps, step('build', 'qwen')] })
    expect(stageOf(rebuilt)).toBe('test')
    expect(stageOf(work({ ...rebuilt, steps: [...rebuilt.steps, step('test', 'gemini')] }))).toBe('review')
    const failedCards = work({
      roles: { cards: 'claude' },
      documents: [cards1],
      steps: [step('cards', 'claude'), step('build', 'qwen'), step('cards', 'claude', 'failed'), step('cards', 'claude', 'handed off')],
    })
    expect(stageOf(failedCards)).toBe('test')
  })
  it('recheck: a build that failed a later re-check undoes the passed builds before it, and no other failure does', () => {
    const rechecked = work({ steps: [step('build', 'claude'), step('build', 'claude', 'failed', { note: 're-checked and failed: provenance' })] })
    expect(stageOf(rechecked)).toBe('build')
    expect(stageOf(work({ steps: [...rechecked.steps, step('build', 'qwen')] }))).toBe('test')
    expect(stageOf(work({ steps: [step('build', 'qwen'), step('build', 'qwen', 'failed', { note: 'failed: vitest' })] }))).toBe('test')
    expect(stageOf(work({ steps: [step('build', 'qwen'), step('fix', 'claude'), step('test', 'claude')] }))).toBe('review')
  })
  it('model: a test counts only when its model is not the builder\'s, so claude-cloud and claude are one model', () => {
    expect(stageOf(work({ steps: [step('build', 'claude'), step('test', 'claude-cloud')] }))).toBe('test')
    expect(stageOf(work({ steps: [step('build', 'claude-cloud'), step('test', 'claude')] }))).toBe('test')
    expect(stageOf(work({ steps: [step('build', 'claude'), step('test', 'gemini')] }))).toBe('review')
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
    expect(cardsNeedApproval(sampleTask('a', 'tasks'))).toBe(false)
    expect(cardsNeedApproval(sampleTask('a', 'tasks', { work: work({ documents: [doc('cards', 1, 'c', 'gemini')] }) }))).toBe(true)
    expect(cardsNeedApproval(sampleTask('a', 'tasks', { work: work({ roles: { cards: 'gemini' } }) }))).toBe(true)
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
