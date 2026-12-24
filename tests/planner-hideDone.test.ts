import { describe, expect, it } from 'vitest'
import { HIDE_DONE_ITEM, SEARCH_PLACE, listPlace, readHideDone, setHideDone, withoutDone } from '../src/planner/hideDone.ts'
import { sampleTask } from './planner-fixtures.ts'

describe('planner hideDone', () => {
  it('places: a list page is named list: and its id, apart from the search page', () => {
    expect(listPlace('shop')).toBe('list:shop')
    expect(SEARCH_PLACE).toBe('search')
    expect(listPlace('search')).not.toBe(SEARCH_PLACE)
    expect(HIDE_DONE_ITEM).toBe('planner-hide-done')
  })
  it('read: the kept places are the strings of a JSON array, each once; anything else hides nothing', () => {
    expect(readHideDone('["list:a","search","list:a",3]')).toEqual(['list:a', 'search'])
    expect(readHideDone(null)).toEqual([])
    expect(readHideDone('not json')).toEqual([])
    expect(readHideDone('{"a":true}')).toEqual([])
    expect(readHideDone('"search"')).toEqual([])
  })
  it('set: hiding adds the place once at the end, showing takes it out, and the array given is not changed', () => {
    const places = ['search']
    expect(setHideDone(places, 'list:a', true)).toEqual(['search', 'list:a'])
    expect(setHideDone(['search', 'list:a'], 'list:a', true)).toEqual(['search', 'list:a'])
    expect(setHideDone(['search', 'list:a'], 'search', false)).toEqual(['list:a'])
    expect(setHideDone(['list:a'], 'search', false)).toEqual(['list:a'])
    expect(places).toEqual(['search'])
  })
  it('without: hiding leaves only the tasks still to do, in order; otherwise every task', () => {
    const tasks = [
      sampleTask('a', 'shop', { title: 'Milk' }),
      sampleTask('b', 'shop', { title: 'Eggs', done: true }),
      sampleTask('c', 'shop', { title: 'Bread' }),
    ]
    expect(withoutDone(tasks, true).map((t) => t.title)).toEqual(['Milk', 'Bread'])
    expect(withoutDone(tasks, false).map((t) => t.title)).toEqual(['Milk', 'Eggs', 'Bread'])
    expect(withoutDone([], true)).toEqual([])
  })
})
