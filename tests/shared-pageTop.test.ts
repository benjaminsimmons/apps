import { describe, expect, it, vi } from 'vitest'
import { openAtTop, pageKey } from '../src/shared/pageTop.ts'
import { parseHash } from '../src/shared/router.ts'

function fakeWindow(scrollY: number, state: unknown = null) {
  const win = {
    scrollY, scrollTo: vi.fn(),
    history: { state, replaceState: vi.fn((next: unknown) => { win.history.state = next }) },
  }
  return win
}
const open = (win: ReturnType<typeof fakeWindow>) => openAtTop(win as unknown as Window)

describe('pageTop', () => {
  it('a new page opens at its top', () => {
    const win = fakeWindow(900)
    open(win)
    expect(win.scrollTo).toHaveBeenCalledWith(0, 0)
  })
  it('a page reached again with Back is left where the browser puts it', () => {
    const win = fakeWindow(0)
    open(win)
    win.scrollY = 900
    open(win)
    expect(win.scrollTo).not.toHaveBeenCalled()
  })
  it('anything else kept in the history entry stays', () => {
    const win = fakeWindow(0, { other: 1 })
    open(win)
    expect(win.history.state).toEqual({ other: 1, pageSeen: true })
  })
  it('the page is the app, the screen and the item, not what is open on it', () => {
    const key = (hash: string) => pageKey(parseHash(hash))
    expect(key('#/planner/list/a?task=1')).toBe(key('#/planner/list/a'))
    expect(key('#/planner/list/a')).not.toBe(key('#/planner/list/b'))
    expect(key('#/planner/settings')).not.toBe(key('#/menu/settings'))
    expect(key('')).toBe(key('#/'))
  })
})
