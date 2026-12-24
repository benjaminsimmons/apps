import { describe, expect, it } from 'vitest'
import { BAD_BACKUP, exportJson, parseJson } from '../src/menu/transfer.ts'
import { MenuError } from '../src/menu/types.ts'
import { sampleData } from './menu-fixtures.ts'

describe('menu transfer: inactive meals', () => {
  it('inactive', () => {
    const data = sampleData()
    data.meals[0] = { ...data.meals[0], inactive: true }
    expect(parseJson(exportJson(data))).toEqual(data)
    expect(parseJson(exportJson(data)).meals[0].inactive).toBe(true)
    const bad = JSON.parse(exportJson(sampleData())) as { meals: Record<string, unknown>[] }
    bad.meals[0].inactive = 'yes'
    expect(() => parseJson(JSON.stringify(bad))).toThrow(MenuError)
    expect(() => parseJson(JSON.stringify(bad))).toThrow(BAD_BACKUP)
  })
})
