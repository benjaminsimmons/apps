import { describe, expect, it } from 'vitest'
import { SIZES, formatTokens, parseTokens, sizeTotal, taskTokens, tokenTotal, workTotal } from '../src/planner/estimates.ts'
import { sampleTask } from './planner-fixtures.ts'

const MSG = 'Write tokens as a number, such as 200k or 1.5M.'

describe('planner estimates', () => {
  it('parse-tokens', () => {
    expect(parseTokens('')).toBeNull()
    expect(parseTokens('   ')).toBeNull()
    expect(parseTokens('200k')).toBe(200000)
    expect(parseTokens('200 K')).toBe(200000)
    expect(parseTokens('1.5M')).toBe(1500000)
    expect(parseTokens('1.5m')).toBe(1500000)
    expect(parseTokens('12,500')).toBe(12500)
    expect(parseTokens(' 950 ')).toBe(950)
    expect(parseTokens('0.0005k')).toBe(1)
    for (const bad of ['20 000', 'lots', '-5k', '1.5G', 'k', '1.k'])
      expect(() => parseTokens(bad)).toThrow(MSG)
  })
  it('format-tokens', () => {
    expect(formatTokens(1500000)).toBe('1.5M')
    expect(formatTokens(2000000)).toBe('2M')
    expect(formatTokens(200000)).toBe('200k')
    expect(formatTokens(180500)).toBe('180.5k')
    expect(formatTokens(1000)).toBe('1k')
    expect(formatTokens(950)).toBe('950')
  })
  it('task-tokens', () => {
    expect(taskTokens(sampleTask('a', 'tasks', { tokensActual: 180000, tokenEstimate: 200000 }))).toBe('180k of 200k tokens')
    expect(taskTokens(sampleTask('a', 'tasks', { tokenEstimate: 1500000 }))).toBe('1.5M tokens')
    expect(taskTokens(sampleTask('a', 'tasks', { tokensActual: 20000 }))).toBe('20k tokens used')
    expect(taskTokens(sampleTask('a', 'tasks'))).toBe('')
  })
  it('size-total', () => {
    const tasks = [
      sampleTask('a', 'tasks', { estimate: 'H' }), sampleTask('b', 'tasks', { estimate: 'L' }),
      sampleTask('c', 'tasks', { estimate: 'H' }), sampleTask('d', 'tasks', { estimate: 'M', done: true }),
      sampleTask('e', 'tasks', { estimate: 'M', deleted: true }), sampleTask('f', 'tasks'),
    ]
    expect(sizeTotal(tasks)).toBe('2 H · 1 L')
    expect(sizeTotal([sampleTask('f', 'tasks')])).toBe('')
    expect(SIZES.map((s) => s.size)).toEqual(['H', 'M', 'L'])
    expect(SIZES[2].label).toBe('L: under an hour')
  })
  it('token-total', () => {
    const est = [sampleTask('a', 'tasks', { tokenEstimate: 200000 }), sampleTask('b', 'tasks', { tokenEstimate: 150000, done: true }), sampleTask('c', 'tasks', { tokenEstimate: 9000000, deleted: true })]
    expect(tokenTotal(est)).toBe('350k tokens')
    expect(tokenTotal([...est, sampleTask('d', 'tasks', { tokensActual: 180000 })])).toBe('180k of 350k tokens')
    expect(tokenTotal([sampleTask('a', 'tasks')])).toBe('')
  })
  it('work-total', () => {
    expect(workTotal([sampleTask('a', 'tasks', { estimate: 'H', tokenEstimate: 350000 }), sampleTask('b', 'tasks', { estimate: 'H' }), sampleTask('c', 'tasks', { estimate: 'L' })])).toBe('2 H · 1 L · 350k tokens')
    expect(workTotal([sampleTask('a', 'tasks', { estimate: 'M' })])).toBe('1 M')
    expect(workTotal([sampleTask('a', 'tasks', { tokenEstimate: 1000 })])).toBe('1k tokens')
    expect(workTotal([])).toBe('')
  })
})
