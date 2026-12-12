// @vitest-environment jsdom
import { act, fireEvent, render, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useDrawer, WIDE } from '../src/shared/drawer.ts'
import { parseHash } from '../src/shared/router.ts'

const at = (hash: string) => parseHash(hash)

function fakeMedia(matches: boolean) {
  let listener: ((e: { matches: boolean }) => void) | null = null
  const query = vi.fn((q: string) => ({
    matches, media: q,
    addEventListener: (_: string, l: (e: { matches: boolean }) => void) => { listener = l },
    removeEventListener: () => { listener = null },
  }))
  Object.defineProperty(window, 'matchMedia', { configurable: true, writable: true, value: query })
  return { query, widen: () => listener?.({ matches: true }), listening: () => listener !== null }
}
afterEach(() => { Reflect.deleteProperty(window, 'matchMedia') })

describe('useDrawer', () => {
  it('closed', () => {
    const { result } = renderHook(() => useDrawer(at('#/menu'), 'menu-nav'))
    expect(result.current.open).toBe(false)
    act(() => result.current.toggle())
    expect(result.current.open).toBe(true)
    act(() => result.current.toggle())
    expect(result.current.open).toBe(false)
    act(() => result.current.toggle())
    act(() => result.current.close())
    expect(result.current.open).toBe(false)
  })
  it('route', () => {
    const { result, rerender } = renderHook(({ hash }) => useDrawer(at(hash), 'menu-nav'), { initialProps: { hash: '#/menu/meals' } })
    act(() => result.current.toggle())
    rerender({ hash: '#/menu/meals' })
    expect(result.current.open).toBe(true)
    rerender({ hash: '#/menu/shopping' })
    expect(result.current.open).toBe(false)
    act(() => result.current.toggle())
    rerender({ hash: '#/menu/shopping?task=1' })
    expect(result.current.open).toBe(false)
  })
  it('dismiss', () => {
    const { getByRole } = render(<><button type="button" aria-controls="menu-nav">Menu</button><a href="#/x">Link</a></>)
    const { result } = renderHook(() => useDrawer(at('#/menu'), 'menu-nav'))
    act(() => result.current.toggle())
    getByRole('link').focus()
    act(() => result.current.dismiss())
    expect(result.current.open).toBe(false)
    expect(document.activeElement).toBe(getByRole('button'))
    const other = renderHook(() => useDrawer(at('#/menu'), 'no-such-menu'))
    act(() => other.result.current.toggle())
    act(() => other.result.current.dismiss())
    expect(other.result.current.open).toBe(false)
  })
  it('escape', () => {
    const { getByRole } = render(<><button type="button" aria-controls="trip-menu">Menu</button><a href="#/x">Link</a></>)
    const { result, unmount } = renderHook(() => useDrawer(at('#/trip'), 'trip-menu'))
    getByRole('link').focus()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(document.activeElement).toBe(getByRole('link'))
    act(() => result.current.toggle())
    fireEvent.keyDown(document, { key: 'Enter' })
    expect(result.current.open).toBe(true)
    act(() => { fireEvent.keyDown(document.body, { key: 'Escape' }) })
    expect(result.current.open).toBe(false)
    expect(document.activeElement).toBe(getByRole('button'))
    act(() => result.current.toggle())
    unmount()
    getByRole('link').focus()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(document.activeElement).toBe(getByRole('link'))
  })
  it('wide', () => {
    expect(WIDE).toBe('(min-width: 48rem)')
    const narrow = fakeMedia(false)
    const { result } = renderHook(() => useDrawer(at('#/menu'), 'menu-nav'))
    act(() => result.current.toggle())
    expect(narrow.query).toHaveBeenCalledWith(WIDE)
    expect(result.current.open).toBe(true)
    expect(narrow.listening()).toBe(true)
    act(() => narrow.widen())
    expect(result.current.open).toBe(false)
    expect(narrow.listening()).toBe(false)
    fakeMedia(true)
    act(() => result.current.toggle())
    expect(result.current.open).toBe(false)
  })
})
