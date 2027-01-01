import { describe, expect, it } from 'vitest'
import { readDecisions, readWork } from '../src/planner/workShape.ts'
import { AT, doc, step, work } from './planner-work-fixtures.ts'

describe('planner work order shape', () => {
  it('work: a work order of the right shape is read as written', () => {
    const w = work({ roles: { build: 'qwen' }, steps: [step('build', 'qwen', 'passed', { note: 'first try', claudeTokens: 1200 })], checks: [{ name: 'tsc', passed: true, output: 'ok', at: AT }],
      documents: [doc('plan', 1, 'Body')], touchesSavedData: true, startedAt: AT, triedAgainAt: AT })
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
  it('qwen-tokens ("Planner: show Qwen\'s tokens on a work order"): Qwen\'s tokens on a step and in the cost are read as written; any that is not a count is left out', () => {
    const w = work({ steps: [step('build', 'qwen', 'passed', { qwenTokens: 5655 })], cost: { claudeTokens: 0, geminiTokens: 0, qwenMinutes: 3, qwenTokens: 6536 } })
    expect(readWork(JSON.parse(JSON.stringify(w)))).toEqual(w)
    const bad = readWork({ ...w, steps: [{ ...step('build', 'qwen'), qwenTokens: -1 }], cost: { ...w.cost, qwenTokens: 'many' } })
    expect([bad?.steps[0].qwenTokens, bad?.cost.qwenTokens]).toEqual([undefined, undefined])
  })
  it('claude-split ("Build queue: record input, output and cache-read tokens separately"): a step\'s Claude input, output and cache-read tokens are read as written; an older step with one total still reads', () => {
    const split = { claudeTokens: 1500, claudeInputTokens: 1200, claudeOutputTokens: 300, claudeCacheReadTokens: 1781461 }
    const w = work({ steps: [step('cards', 'claude', 'passed', split), step('review', 'claude', 'passed', { claudeTokens: 26519 })] })
    expect(readWork(JSON.parse(JSON.stringify(w)))).toEqual(w)
    expect(readWork({ ...w, steps: [{ ...step('cards', 'claude'), claudeCacheReadTokens: 'lots' }] })?.steps[0].claudeCacheReadTokens).toBeUndefined()
  })
})
