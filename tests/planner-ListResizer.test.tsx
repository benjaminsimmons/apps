// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { DEFAULT_LIST_WIDTH, LIST_WIDTH_KEY, ListResizer, MAX_LIST_WIDTH, MIN_LIST_WIDTH, clampWidth, useListWidth } from '../src/planner/ListResizer.tsx'

describe('ListResizer', () => {
  it('clamp', () => {
    expect([MIN_LIST_WIDTH, DEFAULT_LIST_WIDTH, MAX_LIST_WIDTH]).toEqual([160, 256, 480])
    expect(clampWidth(100)).toBe(160)
    expect(clampWidth(300.4)).toBe(300)
    expect(clampWidth(900)).toBe(480)
    expect(clampWidth(NaN)).toBe(256)
  })
  it('stored-width', () => {
    localStorage.clear()
    const first = renderHook(() => useListWidth())
    expect(first.result.current[0]).toBe(256)
    act(() => first.result.current[1](999))
    expect(first.result.current[0]).toBe(480)
    expect(localStorage.getItem(LIST_WIDTH_KEY)).toBe('480')
    localStorage.setItem(LIST_WIDTH_KEY, '320')
    expect(renderHook(() => useListWidth()).result.current[0]).toBe(320)
    localStorage.setItem(LIST_WIDTH_KEY, 'wide')
    expect(renderHook(() => useListWidth()).result.current[0]).toBe(256)
    localStorage.clear()
  })
  it('handle', () => {
    const { container } = render(<ListResizer width={300} onChange={vi.fn()} />)
    const h = screen.getByRole('separator', { name: 'Resize the list panel' })
    expect(container.firstElementChild).toBe(h)
    expect(h.className).toBe('list-resizer')
    expect(h.getAttribute('aria-orientation')).toBe('vertical')
    expect(h.getAttribute('tabindex')).toBe('0')
    expect([h.getAttribute('aria-valuemin'), h.getAttribute('aria-valuemax'), h.getAttribute('aria-valuenow')]).toEqual(['160', '480', '300'])
    expect(h.childElementCount).toBe(0)
  })
  it('keys', () => {
    const onChange = vi.fn()
    render(<ListResizer width={300} onChange={onChange} />)
    const h = screen.getByRole('separator')
    fireEvent.keyDown(h, { key: 'ArrowRight' })
    fireEvent.keyDown(h, { key: 'ArrowLeft' })
    fireEvent.keyDown(h, { key: 'Home' })
    fireEvent.keyDown(h, { key: 'a' })
    expect(onChange.mock.calls).toEqual([[316], [284], [256]])
  })
  it('drag', () => {
    const onChange = vi.fn()
    render(<ListResizer width={256} onChange={onChange} />)
    fireEvent.pointerDown(screen.getByRole('separator'), { clientX: 300 })
    fireEvent.pointerMove(window, { clientX: 350 })
    fireEvent.pointerMove(window, { clientX: 1000 })
    fireEvent.pointerUp(window)
    fireEvent.pointerMove(window, { clientX: 320 })
    expect(onChange.mock.calls).toEqual([[306], [480]])
  })
  it('wrapper', () => {
    const source = readFileSync(fileURLToPath(new URL('../src/planner/ListResizer.tsx', import.meta.url)), 'utf8')
    expect(source).toContain("from './PanelResizer.tsx'")
    expect(source).not.toContain('addEventListener')
  })
})
