import { describe, expect, it } from 'vitest'
import { cleanChange, isChange, readProposal } from '../src/planner/proposalShape.ts'

describe('proposalShape', () => {
  it('shape: settings, layouts and searches of the right shape are changes; anything else is not', () => {
    expect(isChange({ kind: 'setting', setting: 'extras', value: true })).toBe(true)
    expect(isChange({ kind: 'setting', setting: 'repo', value: 'octo/planner' })).toBe(true)
    expect(isChange({ kind: 'setting', setting: 'extras', value: 'on' })).toBe(false)
    expect(isChange({ kind: 'setting', setting: 'theme', value: true })).toBe(false)
    expect(isChange({ kind: 'layout', name: 'Bug', fields: ['notes'], layoutId: 'L1' })).toBe(true)
    expect(isChange({ kind: 'layout', name: 'Bug', fields: [1] })).toBe(false)
    expect(isChange({ kind: 'search', name: 'Late', done: 'open', groups: [[{ id: 'c', field: 'due' }]], layoutId: null })).toBe(true)
    expect(isChange({ kind: 'search', name: 'Late', done: 'some', groups: [] })).toBe(false)
    expect(isChange({ kind: 'search', name: 'Late', done: 'open', groups: [[{ field: 'due' }]] })).toBe(false)
    expect(isChange(null)).toBe(false)
    expect(isChange({ kind: 'nothing' })).toBe(false)
  })

  it('clean: only the parts of the change\'s kind are kept, in copies', () => {
    const groups = [[{ id: 'c', field: 'due' }]]
    const cleaned = cleanChange({ kind: 'search', name: 'Late', done: 'open', groups, extra: 1 } as never)
    expect(cleaned).toEqual({ kind: 'search', name: 'Late', done: 'open', groups })
    expect(cleaned.kind === 'search' && cleaned.groups[0][0]).not.toBe(groups[0][0])
    expect(cleanChange({ kind: 'setting', setting: 'extras', value: true, why: 'x' } as never)).toEqual({ kind: 'setting', setting: 'extras', value: true })
  })

  it('read: a record with an id, a time and a change is read; anything else is null', () => {
    const change = { kind: 'setting', setting: 'moveButtons', value: false }
    expect(readProposal({ id: 'p', updatedAt: 't', change, why: 'Because', deleted: true })).toEqual({ id: 'p', updatedAt: 't', deleted: true, why: 'Because', change })
    expect(readProposal({ id: 'p', updatedAt: 't', change })).toEqual({ id: 'p', updatedAt: 't', why: '', change })
    expect(readProposal({ id: 'p', change })).toBeNull()
    expect(readProposal({ id: 'p', updatedAt: 't', change: { kind: 'x' } })).toBeNull()
    expect(readProposal('p')).toBeNull()
    // "Allow Gemini to alter settings"
    expect(readProposal({ id: 'p', updatedAt: 't', change, by: 'gemini' })).toEqual({ id: 'p', updatedAt: 't', why: '', by: 'gemini', change })
    expect(readProposal({ id: 'p', updatedAt: 't', change, by: 'someone' })).toEqual({ id: 'p', updatedAt: 't', why: '', change })
  })
})
