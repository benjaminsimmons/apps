import { describe, expect, it } from 'vitest'
import { canStart, newWork, NOTHING_TO_START, planTasksToStart, startWork } from '../src/planner/startWork.ts'
import { setAgents } from '../src/planner/agentSettings.ts'
import { sampleData, sampleTask, T0, T1 } from './planner-fixtures.ts'
import { reviewedTask } from './planner-work-fixtures.ts'

// "Planner: start work on a task or a Focus plan from Planner".
describe('planner startWork', () => {
  it('new-work: a new work order has the first agent in use for each role on the Agents page, nothing done yet, and when it started', () => {
    expect(newWork(sampleData(), T1)).toEqual({
      roles: { cards: 'claude', build: 'qwen', test: 'gemini', fix: 'claude', review: 'claude' },
      steps: [], checks: [], cost: { claudeTokens: 0, geminiTokens: 0, qwenMinutes: 0 }, documents: [], startedAt: T1.toISOString(),
    })
    const set = setAgents(sampleData(), { roles: { cards: ['claude', 'gemini'], build: ['claude', 'qwen'], test: ['gemini'], fix: ['claude'], review: ['gemini', 'claude'] } }, T0)
    expect(newWork(set, T1).roles).toEqual({ cards: 'claude', build: 'claude', test: 'gemini', fix: 'claude', review: 'gemini' })
    const low = setAgents(sampleData(), { claudeRunningLow: true }, T0)
    expect([newWork(low, T1).roles.cards, newWork(low, T1).roles.fix, newWork(low, T1).roles.review]).toEqual(['gemini', 'claude', 'gemini'])   // every role with Claude first ("Build queue: follow Claude's 5-hour and weekly limits, not a monthly cap")
  })
  it('start: each task named that can start gets a work order and its own change time; the others are left as they were', () => {
    const data = sampleData([sampleTask('a', 'tasks'), sampleTask('b', 'tasks'), sampleTask('c', 'tasks', { done: true }), reviewedTask()])
    const after = startWork(data, ['a', 'c', 'w'], T1)
    const task = (id: string) => after.tasks.find((t) => t.id === id)!
    expect(task('a').work?.startedAt).toBe(T1.toISOString())
    expect(task('a').updatedAt).toBe(T1.toISOString())
    expect(task('a').work?.roles.cards).toBe('claude')
    expect(task('b')).toBe(data.tasks[1])
    expect(task('c')).toBe(data.tasks[2])
    expect(task('w')).toBe(data.tasks[3])
    expect(() => startWork(data, ['b'], T1)).not.toThrow()
    expect(() => startWork(data, ['c', 'w', 'gone'], T1)).toThrow(NOTHING_TO_START)
  })
  it('can-start: only an open task with no work order can start', () => {
    expect(canStart(sampleTask('a', 'tasks'))).toBe(true)
    expect(canStart(sampleTask('a', 'tasks', { done: true }))).toBe(false)
    expect(canStart(sampleTask('a', 'tasks', { deleted: true }))).toBe(false)
    expect(canStart(reviewedTask())).toBe(false)
  })
  it('plan: the open tasks of a Focus plan with no work order yet', () => {
    const data = sampleData([sampleTask('a', 'tasks', { focusId: 'p' }), sampleTask('b', 'tasks', { focusId: 'p', done: true }), sampleTask('c', 'tasks'), reviewedTask({ focusId: 'p' })])
    expect(planTasksToStart(data, 'p').map((t) => t.id)).toEqual(['a'])
  })
})
