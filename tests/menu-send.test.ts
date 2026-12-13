import { describe, expect, it } from 'vitest'
import { sendData, sendName } from '../src/menu/send.ts'
import { exportJson, parseJson } from '../src/menu/transfer.ts'
import { sampleData } from './menu-fixtures.ts'

describe('menu send', () => {
  it('send-meals: only the live ticked meals, whole, in list order, no week or preferences', () => {
    const data = sampleData()
    data.meals[0] = { ...data.meals[0], recipe: 'Brown the mince.' }
    data.meals[2] = { ...data.meals[2], deleted: true }
    const sent = sendData(data, ['fish', 'spag', 'salad', 'nope'])
    expect(sent).toEqual({ version: 1, meals: [data.meals[0], data.meals[3]], weeks: [] })
    expect('prefs' in sent).toBe(false)
    expect(parseJson(exportJson(sent))).toEqual(sent)
  })
  it('send-name', () => {
    expect(sendName(1, 'Ben')).toBe('1 meal from Ben.json')
    expect(sendName(3, 'Ben')).toBe('3 meals from Ben.json')
    expect(sendName(2, '  ')).toBe('2 meals.json')
  })
})
