// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { PanelResizer, clampTo, useStoredWidth } from '../src/planner/PanelResizer.tsx'

const limits = { min: 160, max: 480, dflt: 256 }
const handle = (edge: 'left' | 'right', onChange = vi.fn()) => {
  render(<PanelResizer width={300} onChange={onChange} limits={limits} className="x-resizer" label="Resize it" edge={edge} />)
  return { el: screen.getByRole('separator', { name: 'Resize it' }), onChange }
}

describe('PanelResizer', () => {
  it('clamp', () => {
    expect([100, 300.4, 900, NaN].map((w) => clampTo(w, limits))).toEqual([160, 300, 480, 256])
  })
  it('stored-width', () => {
    localStorage.clear()
    const first = renderHook(() => useStoredWidth('k', limits))
    expect(first.result.current[0]).toBe(256)
    act(() => first.result.current[1](999))
    expect(first.result.current[0]).toBe(480)
    expect(localStorage.getItem('k')).toBe('480')
    expect(renderHook(() => useStoredWidth('k', limits)).result.current[0]).toBe(480)
    localStorage.clear()
  })
  it('handle', () => {
    const { el } = handle('right')
    expect(el.className).toBe('x-resizer')
    expect([el.getAttribute('aria-valuemin'), el.getAttribute('aria-valuemax'), el.getAttribute('aria-valuenow')]).toEqual(['160', '480', '300'])
    expect(el.tabIndex).toBe(0)
  })
  it('keys', () => {
    const right = handle('right')
    fireEvent.keyDown(right.el, { key: 'ArrowRight' })
    fireEvent.keyDown(right.el, { key: 'Home' })
    fireEvent.keyDown(right.el, { key: 'a' })
    expect(right.onChange.mock.calls).toEqual([[316], [256]])
    cleanup()
    const left = handle('left')
    fireEvent.keyDown(left.el, { key: 'ArrowLeft' })
    fireEvent.keyDown(left.el, { key: 'ArrowRight' })
    expect(left.onChange.mock.calls).toEqual([[316], [284]])
  })
  it('drag', () => {
    const left = handle('left')
    fireEvent.pointerDown(left.el, { clientX: 500 })
    fireEvent.pointerMove(window, { clientX: 450 })
    fireEvent.pointerUp(window)
    fireEvent.pointerMove(window, { clientX: 100 })
    expect(left.onChange.mock.calls).toEqual([[350]])
  })
})
