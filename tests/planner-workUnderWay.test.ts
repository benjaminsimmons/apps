// What the build queue is working on ("App Builder: Waiting for you shows what is being worked on now").
import { describe, expect, it } from 'vitest'
import { workUnderWay } from '../src/planner/workUnderWay.ts'
import { setAgents } from '../src/planner/agentSettings.ts'
import { setDevAreas } from '../src/planner/codingSetting.ts'
import type { Task } from '../src/planner/types.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'
import { AT, decision, doc, onTestTask, reviewedTask, step, work } from './planner-work-fixtures.ts'

const LATER = '2027-03-05T12:00:00.000Z'
const now = (task: Task) => workUnderWay(sampleData([task])).map((u) => u.now)
const task = (extra: Parameters<typeof work>[0]) => sampleTask('w', 'tasks', { work: work(extra) })

describe('workUnderWay', () => {
  it('names the step and who has it, from the first to the test site', () => {
    const roles = { cards: 'claude', build: 'qwen', test: 'gemini', review: 'claude' }
    const brief = doc('cards', 1, '# Brief')
    expect(now(task({ roles }))).toEqual(['Cards and tests, by Claude'])
    expect(now(task({ roles, documents: [brief], steps: [step('cards', 'claude')] }))).toEqual(['Typing the code, by Qwen'])
    expect(now(task({ roles, documents: [brief], steps: [step('cards', 'claude'), step('build', 'qwen')] }))).toEqual(['Testing, by Gemini'])
    expect(now(task({ roles, documents: [brief], steps: [step('cards', 'claude'), step('build', 'qwen'), step('test', 'gemini')] }))).toEqual(['Review, by Claude'])
    expect(now(reviewedTask())).toEqual(['Going onto the test site'])
  })
  it('handed on: the next agent on the Agents page has the step, until Try again gives it back', () => {
    const steps = [step('build', 'qwen', 'handed off')]
    expect(now(task({ roles: { build: 'qwen' }, steps }))).toEqual(['Typing the code, by Claude'])
    expect(now(task({ roles: { build: 'qwen' }, steps, triedAgainAt: LATER }))).toEqual(['Typing the code, by Qwen'])
  })
  it('tester: never the builder\'s model, so a test Gemini hands on goes past Qwen to Claude', () => {
    expect(now(task({ roles: { build: 'qwen', test: 'gemini' }, steps: [step('build', 'qwen'), step('test', 'gemini', 'handed off')] }))).toEqual(['Testing, by Claude'])
  })
  it('low: while Claude is running low Gemini has a step that would pass on to Claude, but never the code', () => {
    const low = (t: Task) => workUnderWay(setAgents(sampleData([t]), { claudeRunningLow: true }, new Date(AT))).map((u) => u.now)
    const built = [step('build', 'qwen'), step('test', 'gemini'), step('review', 'qwen', 'handed off')]
    expect(low(task({ roles: { build: 'qwen', review: 'qwen' }, steps: built }))).toEqual(['Review, by Gemini'])
    expect(low(task({ roles: { build: 'qwen' }, steps: [step('build', 'qwen', 'handed off')] }))).toEqual(['Typing the code, by Claude'])
  })
  it('new cards: a hand-off before them no longer counts', () => {
    const steps = [step('build', 'qwen', 'handed off'), step('cards', 'claude')]
    expect(now(task({ roles: { build: 'qwen' }, steps, documents: [doc('cards', 1, '# Brief')] }))).toEqual(['Typing the code, by Qwen'])
  })
  it('back to the cards: a build the cards\' own tests stopped has its cards written again', () => {
    const steps = [step('cards', 'claude'), step('build', 'qwen', 'failed', { note: 'back to the cards: type errors' })]
    expect(now(task({ roles: { cards: 'claude', build: 'qwen' }, steps, documents: [doc('cards', 1, 'Cards')] }))).toEqual(['Cards and tests, by Claude'])
  })
  it('leaves out a task outside the development areas, which the runner never takes', () => {
    expect(workUnderWay(setDevAreas(sampleData([task({})]), [], new Date(AT)))).toEqual([])
  })
  it('sent back: it is being fixed, then tested by another model, then reviewed again', () => {
    const t = onTestTask()
    const review = t.work?.documents[0]
    if (review === undefined || t.work === undefined) throw new Error('the fixture has a review')
    const sent = { ...t, decisions: [decision(review, 'send back')] }
    expect(now(sent)).toEqual(['Fixing, by Claude'])
    const fixed = (...more: ReturnType<typeof step>[]) => now({ ...sent, work: { ...t.work!, steps: [...t.work!.steps, step('fix', 'claude'), ...more] } })
    expect(fixed()).toEqual(['Testing, by Gemini'])
    expect(fixed(step('test', 'gemini', 'handed off'))).toEqual(['Testing, by Qwen'])
    expect(fixed(step('test', 'gemini'))).toEqual(['Review, by Claude'])
  })
  it('last: how the last step ended and when; before the first, when work started', () => {
    const [first] = workUnderWay(sampleData([task({ startedAt: AT })]))
    expect([first.last, first.startedAt]).toEqual([undefined, AT])
    const [next] = workUnderWay(sampleData([task({ steps: [step('build', 'qwen', 'failed')] })]))
    expect(next.last).toEqual({ text: 'Typing the code, by Qwen, did not pass, so it is tried again', at: AT })
  })
  it('held: a build waiting for Claude says why', () => {
    const checks = [{ name: 'waiting for Claude', passed: false, at: AT, output: 'Claude is over its limit.' }]
    expect(workUnderWay(sampleData([task({ roles: { build: 'claude' }, checks })]))[0].held).toBe('Claude is over its limit.')
  })
  it('leaves out what waits for the person, has stopped, is finished, or has no work', () => {
    const stopped = task({ checks: [{ name: 'stopped', passed: false, at: AT, output: 'x' }] })
    const gemini = task({ documents: [doc('cards', 1, '# Brief', 'gemini')] })
    expect([onTestTask(), stopped, gemini, { ...task({}), done: true }, sampleTask('a', 'tasks')].map(now)).toEqual([[], [], [], [], []])
  })
})
