// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { readFlag, useStoredFlag } from '../src/shared/storedFlag.ts'

describe('shared stored flag', () => {
  it('remember: the flag starts off, is kept under its key, and is read back on the next visit', () => {
    localStorage.clear()
    const first = renderHook(() => useStoredFlag('test-flag'))
    expect(first.result.current[0]).toBe(false)
    act(() => first.result.current[1](true))
    expect([first.result.current[0], localStorage.getItem('test-flag')]).toEqual([true, 'true'])
    first.unmount()
    expect(renderHook(() => useStoredFlag('test-flag')).result.current[0]).toBe(true)
  })
  it('no-storage: a browser that keeps nothing still turns the flag on until the page is reloaded', () => {
    const get = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked') })
    const set = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked') })
    expect(readFlag('test-flag')).toBe(false)
    const { result } = renderHook(() => useStoredFlag('test-flag'))
    act(() => result.current[1](true))
    expect(result.current[0]).toBe(true)
    get.mockRestore()
    set.mockRestore()
  })
})
