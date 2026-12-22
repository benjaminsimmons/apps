// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useSprintMode } from '../src/planner/useSprintMode.ts'

describe('useSprintMode', () => {
  it('kept-on-device: the mode starts off, and turning it on is kept on this device', () => {
    // "Have a sprint planning mode"
    localStorage.clear()
    const first = renderHook(() => useSprintMode())
    expect(first.result.current[0]).toBe(false)
    act(() => { first.result.current[1](true) })
    expect(first.result.current[0]).toBe(true)
    expect(localStorage.getItem('planner-sprint-mode')).toBe('1')
    expect(renderHook(() => useSprintMode()).result.current[0]).toBe(true)
    act(() => { first.result.current[1](false) })
    expect(localStorage.getItem('planner-sprint-mode')).toBe(null)
  })
})
