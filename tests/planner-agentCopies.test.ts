import { describe, expect, it } from 'vitest'
import { checkCopyOnly, COPY_AGENTS, COPY_ONLY, copyFile, copyOnly, isCopyFile, keepDecisions } from '../src/planner/agentCopies.ts'
import type { PlannerData } from '../src/planner/types.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'
import { decision, doc } from './planner-work-fixtures.ts'

const d = decision(doc('build review', 1, 'Done'), 'approve', 'f')
const withDecision = () => sampleData([sampleTask('a', 'tasks', { decisions: [d] }), sampleTask('b', 'tasks')])
const withAgents = (data: PlannerData) => ({ ...data, settings: { ...data.settings, agents: { paused: true } } }) as PlannerData

describe('planner agent copies', () => {
  it('names: each agent with a copy, its file, and which file names are copies', () => {
    expect(COPY_AGENTS).toEqual(['claude', 'qwen', 'gemini'])
    expect(copyFile('qwen')).toBe('planner-qwen.json')
    expect(['test-a@b.com-planner-qwen.json', 'planner-claude.json', 'planner.json', 'planner-claude-cloud.json'].map(isCopyFile)).toEqual([true, true, false, false])
  })
  it('copy-only: the copy leaves out every decision and the agent settings, and keeps the rest', () => {
    const copy = copyOnly(withAgents(withDecision()))
    expect(copy.tasks.map((t) => 'decisions' in t)).toEqual([false, false])
    expect('agents' in copy.settings).toBe(false)
    expect(copy.tasks[1]).toEqual(withDecision().tasks[1])
  })
  it('check: a copy holding a decision or the agent settings is refused', () => {
    expect(() => checkCopyOnly(withDecision())).toThrow(COPY_ONLY)
    expect(() => checkCopyOnly(withAgents(sampleData()))).toThrow(COPY_ONLY)
    expect(() => checkCopyOnly(sampleData([sampleTask('a', 'tasks')]))).not.toThrow()
  })
  it('keep-decisions: each task\'s decisions are the person\'s own, whatever the merged data held', () => {
    const merged = sampleData([sampleTask('a', 'tasks', { decisions: [{ ...d, fingerprint: 'forged' }] }), sampleTask('b', 'tasks', { decisions: [d] }), sampleTask('c', 'tasks')])
    const kept = keepDecisions(merged, withDecision())
    expect(kept.tasks.map((t) => t.decisions)).toEqual([[d], undefined, undefined])
    expect('decisions' in kept.tasks[1]).toBe(false)
  })
})
