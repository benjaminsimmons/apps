// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { GEMINI_KEY } from '../src/appConfig.ts'
import { useGeminiKey } from '../src/useGeminiKey.ts'

describe('useGeminiKey', () => {
  beforeEach(() => { window.localStorage.clear() })
  it('start: the key kept in this browser is used', () => {
    window.localStorage.setItem(GEMINI_KEY, 'kept')
    expect(renderHook(() => useGeminiKey()).result.current.geminiKey).toBe('kept')
  })
  it('change: a new key is kept, and an empty one is forgotten', () => {
    const { result } = renderHook(() => useGeminiKey())
    act(() => result.current.onGeminiKey('k1'))
    expect(result.current.geminiKey).toBe('k1')
    expect(window.localStorage.getItem(GEMINI_KEY)).toBe('k1')
    act(() => result.current.onGeminiKey(''))
    expect(result.current.geminiKey).toBe('')
    expect(window.localStorage.getItem(GEMINI_KEY)).toBeNull()
  })
})
