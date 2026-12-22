import { describe, expect, it } from 'vitest'
import { readDecisions, readWork } from '../src/planner/workShape.ts'
import { AT, doc, step, work } from './planner-work-fixtures.ts'

describe('planner work order shape', () => {
  it('work: a work order of the right shape is read as written', () => {
    const w = work({ roles: { build: 'qwen' }, steps: [step('build', 'qwen', 'passed', { note: 'first try', claudeTokens: 1200 })], checks: [{ name: 'tsc', passed: true, output: 'ok', at: AT }],
      documents: [doc('plan', 1, 'Body')], touchesSavedData: true, startedAt: AT })
    expect(readWork(JSON.parse(JSON.stringify(w)))).toEqual(w)
  })
  it('wrong-parts: parts of the wrong shape are left out, and a missing cost counts as nothing', () => {
    const raw = { roles: { build: 'qwen', dance: 'qwen', test: 4 }, steps: [step('build', 'qwen'), { role: 'build' }], checks: [{ name: 'tsc' }],
      documents: [doc('plan', 1, 'Body'), { type: 'poem', round: 1, body: '', submittedAt: AT, by: 'x' }] }
    const w = readWork(raw)
    expect(w).toEqual({ roles: { build: 'qwen' }, steps: [step('build', 'qwen')], checks: [], cost: { claudeTokens: 0, geminiTokens: 0, qwenMinutes: 0 }, documents: [doc('plan', 1, 'Body')] })
    expect(readWork('nothing')).toBeUndefined()
  })
  it('decisions: decisions of the right shape are kept with their comments; none of the right shape is undefined', () => {
    const d = { documentType: 'build review', round: 1, answer: 'send back', fingerprint: 'ab12', at: AT, comments: [{ line: 2, text: 'Line two', comment: 'Shorter' }, { line: 'x' }] }
    expect(readDecisions([d, { answer: 'maybe' }])).toEqual([{ ...d, comments: [{ line: 2, text: 'Line two', comment: 'Shorter' }] }])
    expect(readDecisions([{ answer: 'maybe' }])).toBeUndefined()
    expect(readDecisions(undefined)).toBeUndefined()
  })
})
