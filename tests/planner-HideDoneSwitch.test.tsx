// @vitest-environment jsdom
import { act, render, renderHook, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { HideDoneSwitch, useHideDone } from '../src/planner/HideDoneSwitch.tsx'

describe('planner HideDoneSwitch', () => {
  it('switch: a labelled switch that is checked while hiding and reports its new value', async () => {
    const onHide = vi.fn()
    const { rerender } = render(<HideDoneSwitch hide={false} onHide={onHide} />)
    const box = screen.getByRole('switch', { name: 'Hide completed tasks' })
    expect(box).toHaveProperty('checked', false)
    expect(box.hasAttribute('required')).toBe(false)
    await userEvent.click(box)
    expect(onHide).toHaveBeenLastCalledWith(true)
    rerender(<HideDoneSwitch hide={true} onHide={onHide} />)
    expect(screen.getByRole('switch', { name: 'Hide completed tasks' })).toHaveProperty('checked', true)
    await userEvent.click(screen.getByRole('switch', { name: 'Hide completed tasks' }))
    expect(onHide).toHaveBeenLastCalledWith(false)
  })
  it('remember: each place keeps its own choice in this browser, read back on the next visit', () => {
    localStorage.clear()
    const first = renderHook(() => useHideDone('list:shop'))
    expect(first.result.current[0]).toBe(false)
    act(() => first.result.current[1](true))
    expect(first.result.current[0]).toBe(true)
    expect(JSON.parse(localStorage.getItem('planner-hide-done') ?? 'null')).toEqual(['list:shop'])
    first.unmount()
    expect(renderHook(() => useHideDone('search')).result.current[0]).toBe(false)
    expect(renderHook(() => useHideDone('list:shop')).result.current[0]).toBe(true)
  })
  it('remember: a hook whose place changes shows the new place\'s own choice, and saving keeps the other places', () => {
    localStorage.setItem('planner-hide-done', JSON.stringify(['search']))
    const { result, rerender } = renderHook(({ place }) => useHideDone(place), { initialProps: { place: 'list:shop' } })
    expect(result.current[0]).toBe(false)
    act(() => result.current[1](true))
    rerender({ place: 'list:tasks' })
    expect(result.current[0]).toBe(false)
    rerender({ place: 'list:shop' })
    expect(result.current[0]).toBe(true)
    expect(JSON.parse(localStorage.getItem('planner-hide-done') ?? 'null')).toEqual(['search', 'list:shop'])
    act(() => result.current[1](false))
    expect(result.current[0]).toBe(false)
    expect(JSON.parse(localStorage.getItem('planner-hide-done') ?? 'null')).toEqual(['search'])
  })
  it('no-storage: a browser that keeps nothing hides nothing at first, and the switch still holds until reload', () => {
    const get = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked') })
    const set = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked') })
    const { result } = renderHook(() => useHideDone('search'))
    expect(result.current[0]).toBe(false)
    act(() => result.current[1](true))
    expect(result.current[0]).toBe(true)
    get.mockRestore()
    set.mockRestore()
  })
})
