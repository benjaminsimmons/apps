import { describe, expect, it } from 'vitest'
import {
  NAME_NEEDED, PAGE_NAME_MAX, PAGE_NOT_FOUND, addPage, deletePage, isSavedPage, livePages, pageName, renamePage, type SavedPage,
} from '../src/shared/savedPages.ts'
import { NOT_A_PAGE, PAGE_MAX } from '../src/shared/aiAnswer.ts'

const NOW = new Date(2027, 0, 3, 9, 0)
const LATER = new Date(2027, 0, 4, 9, 0)
const HTML = '<!DOCTYPE html><html><body>Hi</body></html>'
const one: SavedPage[] = [{ id: 'p1', updatedAt: NOW.toISOString(), name: 'Shopping by shop', html: HTML, savedOn: '2027-01-03' }]

describe('savedPages', () => {
  it('name', () => {
    expect(pageName('  A chart of my week  \nwith colours')).toBe('A chart of my week')
    expect(pageName('   ')).toBe("Gemini's page")
    expect(pageName('x'.repeat(200))).toHaveLength(PAGE_NAME_MAX)
  })
  it('live', () => {
    expect(livePages(undefined)).toEqual([])
    expect(livePages([...one, { ...one[0], id: 'p2', deleted: true }])).toEqual(one)
  })
  it('add', () => {
    const list = addPage(undefined, '  Shopping by shop ', HTML, NOW, 'p1')
    expect(list).toEqual(one)
    const two = addPage(list, 'Second', HTML, LATER, 'p2')
    expect(two.map((p: SavedPage) => p.id)).toEqual(['p1', 'p2'])
    expect(two[1].savedOn).toBe('2027-01-04')
    expect(list).toHaveLength(1)
    expect(addPage([], 'y'.repeat(200), HTML, NOW, 'p3')[0].name).toHaveLength(PAGE_NAME_MAX)
    expect(() => addPage(list, '  ', HTML, NOW, 'p3')).toThrow(NAME_NEEDED)
    expect(() => addPage(list, 'Big', 'x'.repeat(PAGE_MAX + 1), NOW, 'p3')).toThrow(NOT_A_PAGE)
  })
  it('rename', () => {
    const list = renamePage(one, 'p1', ' By shop ', LATER)
    expect(list[0]).toEqual({ ...one[0], name: 'By shop', updatedAt: LATER.toISOString() })
    expect(one[0].name).toBe('Shopping by shop')
    expect(() => renamePage(one, 'p1', ' ', LATER)).toThrow(NAME_NEEDED)
    expect(() => renamePage(one, 'nope', 'X', LATER)).toThrow(PAGE_NOT_FOUND)
  })
  it('delete', () => {
    const list = deletePage(one, 'p1', LATER)
    expect(list).toEqual([{ ...one[0], deleted: true, updatedAt: LATER.toISOString() }])
    expect(livePages(list)).toEqual([])
    expect(() => deletePage(list, 'p1', LATER)).toThrow(PAGE_NOT_FOUND)
    expect(() => deletePage(undefined, 'p1', LATER)).toThrow(PAGE_NOT_FOUND)
  })
  it('valid', () => {
    expect(isSavedPage(one[0])).toBe(true)
    expect(isSavedPage({ ...one[0], deleted: true })).toBe(true)
    expect(isSavedPage({ ...one[0], deleted: 'yes' })).toBe(false)
    expect(isSavedPage({ ...one[0], html: 3 })).toBe(false)
    expect(isSavedPage([one[0]])).toBe(false)
    expect(isSavedPage(null)).toBe(false)
  })
})
