// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NAV_HIDDEN_KEY, useNavHidden } from '../src/menu/navPanel.ts'
import { useStoredFlag } from '../src/shared/storedFlag.ts'

vi.mock('../src/shared/storedFlag.ts', async (importOriginal) => {
  const real = await importOriginal<typeof import('../src/shared/storedFlag.ts')>()
  return { ...real, useStoredFlag: vi.fn(real.useStoredFlag) }
})

describe('navPanel', () => {
  beforeEach(() => { localStorage.clear(); vi.restoreAllMocks(); vi.mocked(useStoredFlag).mockClear() })
  it('key', () => {
    expect(NAV_HIDDEN_KEY).toBe('menu-nav-hidden')
  })
  it('shared', () => {
    const { result } = renderHook(() => useNavHidden())
    expect(vi.mocked(useStoredFlag)).toHaveBeenCalledWith(NAV_HIDDEN_KEY)
    act(() => { result.current[1](true) })
    expect(result.current[0]).toBe(true)
  })
  it('starts-shown', () => {
    const { result } = renderHook(() => useNavHidden())
    expect(result.current[0]).toBe(false)
  })
  it('remembers', () => {
    const { result } = renderHook(() => useNavHidden())
    act(() => { result.current[1](true) })
    expect(result.current[0]).toBe(true)
    expect(localStorage.getItem(NAV_HIDDEN_KEY)).toBe('true')
    const again = renderHook(() => useNavHidden())
    expect(again.result.current[0]).toBe(true)
    act(() => { again.result.current[1](false) })
    expect(localStorage.getItem(NAV_HIDDEN_KEY)).toBe('false')
    expect(renderHook(() => useNavHidden()).result.current[0]).toBe(false)
  })
  it('only-true-hides', () => {
    localStorage.setItem(NAV_HIDDEN_KEY, 'yes')
    expect(renderHook(() => useNavHidden()).result.current[0]).toBe(false)
  })
  it('storage-fails', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked') })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked') })
    const { result } = renderHook(() => useNavHidden())
    expect(result.current[0]).toBe(false)
    act(() => { result.current[1](true) })
    expect(result.current[0]).toBe(true)
  })
})
