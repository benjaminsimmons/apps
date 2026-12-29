import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { amountText, setText, setsText, targetText } from '../src/exercise/format.ts'

describe('exercise format', () => {
  it('imports', () => {
    const source = readFileSync(fileURLToPath(new URL('../src/exercise/format.ts', import.meta.url)), 'utf8')
    const froms = [...source.matchAll(/ from '([^']+)'/g)].map((m) => m[1])
    expect([...new Set(froms)]).toEqual(['./types.ts'])
    expect(amountText(5, 'kilograms')).toBe('5 kg')
  })
  it('amount', () => {
    expect(amountText(10, 'reps')).toBe('10 reps')
    expect(amountText(2.5, 'kilometres')).toBe('2.5 km')
    expect(amountText(20, 'seconds')).toBe('20 s')
    expect([60, 90, 119, 120, 130, 600].map((n) => amountText(n, 'seconds'))).toEqual(['60 s', '90 s', '119 s', '2 min', '130 s', '10 min'])
    expect(amountText(120, 'reps')).toBe('120 reps')
  })
  it('set', () => {
    expect(setText({ reps: 10, kilograms: 5 }, ['reps', 'kilograms'])).toBe('10 reps, 5 kg')
    expect(setText({ kilograms: 5, reps: 10 }, ['kilograms', 'reps'])).toBe('5 kg, 10 reps')
    expect(setText({ kilograms: 5, seconds: 3 }, ['reps', 'kilograms'])).toBe('5 kg')
    expect(setText({}, ['reps'])).toBe('')
  })
  it('target', () => {
    expect(targetText({ sets: 2, target: { reps: 10 } }, ['reps'])).toBe('2 sets of 10 reps')
    expect(targetText({ sets: 1, target: { seconds: 20 } }, ['seconds'])).toBe('1 set of 20 s')
    expect(targetText({ sets: 3, target: {} }, ['reps'])).toBe('3 sets')
    expect(targetText({ sets: 2, target: { reps: 10, kilograms: 5 } }, ['reps', 'kilograms'])).toBe('2 sets of 10 reps, 5 kg')
    expect(targetText({ sets: 1, target: { reps: 10 } }, ['seconds'])).toBe('1 set')
  })
  it('sets', () => {
    expect(setsText([{ reps: 10 }, { reps: 9 }], ['reps'])).toBe('10 reps / 9 reps')
    expect(setsText([{ reps: 10 }, { seconds: 9 }, { reps: 8 }], ['reps'])).toBe('10 reps / 8 reps')
    expect(setsText([], ['reps'])).toBe('')
  })
})
