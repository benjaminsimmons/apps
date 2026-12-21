import { describe, expect, it } from 'vitest'
import { LIST_COLOURS, listColour, setListColour } from '../src/planner/listColours.ts'
import { sampleData } from './planner-fixtures.ts'

const now = new Date('2027-03-05T10:00:00.000Z')

describe('planner list colours', () => {
  it('palette: seven named colours to choose from', () => {
    expect(LIST_COLOURS).toEqual([['blue', 'Blue'], ['green', 'Green'], ['amber', 'Amber'], ['red', 'Red'], ['purple', 'Purple'], ['teal', 'Teal'], ['pink', 'Pink']])
  })
  it('set: a colour is saved on the list with its change time, null takes it off, and a missing list is left alone', () => {
    const d = sampleData()
    const coloured = setListColour(d, 'shop', 'green', now)
    expect([coloured.lists[1].colour, coloured.lists[1].updatedAt]).toEqual(['green', now.toISOString()])
    expect(coloured.lists[0]).toBe(d.lists[0])
    expect('colour' in setListColour(coloured, 'shop', null, now).lists[1]).toBe(false)
    expect(setListColour(d, 'nope', 'red', now)).toBe(d)
  })
  it('read: a colour from a later version or a bad file counts as none', () => {
    const list = sampleData().lists[0]
    expect(listColour({ ...list, colour: 'teal' })).toBe('teal')
    expect(listColour({ ...list, colour: 'ultraviolet' as never })).toBeNull()
    expect(listColour(list)).toBeNull()
  })
})
