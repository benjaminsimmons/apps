import { describe, expect, it, vi } from 'vitest'
import { pageKey, pageOpener } from '../src/shared/pageTop.ts'
import { parseHash } from '../src/shared/router.ts'

function fakeWindow(keys: string[] | null) {
  const entries = (keys ?? []).map((key) => ({ key }))
  const navigation = { currentEntry: entries.at(-1) ?? null, entries: () => entries }
  const win = { scrollY: 0, scrollTo: vi.fn(), ...(keys === null ? {} : { navigation }) }
  const opened = pageOpener(win as unknown as Window)
  /** The page opens at a history entry, with the window scrolled this far down. */
  const open = (key: string, scrollY: number) => {
    navigation.currentEntry = { key }
    win.scrollY = scrollY
    win.scrollTo.mockClear()
    opened()
    return win.scrollTo.mock.calls
  }
  return open
}

describe('pageTop', () => {
  it('a new page opens at its top, and one reached again is left alone', () => {
    const open = fakeWindow(['a'])
    expect(open('a', 900)).toEqual([])
    expect(open('b', 900)).toEqual([[0, 0]])
    expect(open('a', 900)).toEqual([])
    expect(open('b', 900)).toEqual([])
    expect(open('c', 0)).toEqual([])
  })
  it('after a reload, Back to a page from before it is left alone', () => {
    const open = fakeWindow(['a', 'b'])
    open('b', 0)
    expect(open('a', 900)).toEqual([])
  })
  it('a browser without history entries opens every later page at its top', () => {
    const open = fakeWindow(null)
    expect(open('a', 900)).toEqual([])
    expect(open('b', 900)).toEqual([[0, 0]])
  })
  it('the page is the app, the screen and the item, not what is open on it', () => {
    const key = (hash: string) => pageKey(parseHash(hash))
    expect(key('#/planner/list/a?task=1')).toBe(key('#/planner/list/a'))
    expect(key('#/planner/list/a')).not.toBe(key('#/planner/list/b'))
    expect(key('#/planner/settings')).not.toBe(key('#/menu/settings'))
    expect(key('')).toBe(key('#/'))
  })
})
