import { describe, expect, it } from 'vitest'
import { arrayIn, isObject, textOf } from '../src/shared/replyJson.ts'

describe('replyJson', () => {
  it('is-object', () => {
    expect(isObject({ a: 1 })).toBe(true)
    expect(isObject({})).toBe(true)
    expect(isObject(null)).toBe(false)
    expect(isObject([1, 2])).toBe(false)
    expect(isObject('text')).toBe(false)
    expect(isObject(3)).toBe(false)
  })
  it('text-of', () => {
    expect(textOf('  Thai  ', 60)).toBe('Thai')
    expect(textOf('abcdef', 3)).toBe('abc')
    expect(textOf('   abcdef', 3)).toBe('abc')
    expect(textOf(42, 10)).toBe('')
    expect(textOf(null, 10)).toBe('')
    expect(textOf(undefined, 10)).toBe('')
  })
  it('array-in', () => {
    expect(arrayIn('Here: [1, {"a": 2}] done')).toEqual([1, { a: 2 }])
    expect(arrayIn('[]')).toEqual([])
    expect(arrayIn('no list here')).toBeNull()
    expect(arrayIn('[1, 2')).toBeNull()
    expect(arrayIn('] before [')).toBeNull()
    expect(arrayIn('[not json]')).toBeNull()
  })
})
