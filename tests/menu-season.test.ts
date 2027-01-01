import { describe, expect, it } from 'vitest'
import { applyBulk, bulkPrompt, describeBulk, parseBulk } from '../src/menu/bulk.ts'
import { copyForSeason, inSeasonFirst, seasonOf, seasonsLine, setSeasons, suits, versionsLeft } from '../src/menu/season.ts'
import { addSuggestedMeal, parseSuggestReply, suggestPrompt } from '../src/menu/suggest.ts'
import { exportJson, parseJson } from '../src/menu/transfer.ts'
import { fillWeek, pickVaried } from '../src/menu/variety.ts'
import type { Meal, MenuData, Season } from '../src/menu/types.ts'
import { NOW, sampleData } from './menu-fixtures.ts'

const meal = (data: MenuData, id: string): Meal => data.meals.find((m) => m.id === id)!
const mark = (data: MenuData, id: string, ...s: Season[]) => setSeasons(data, id, s, NOW)

describe('meals for each season', () => {
  it("follows Australia's seasons, in words", () => {
    expect(['2026-12-01', '2027-02-28', '2027-03-01', '2027-06-01', '2027-08-31', '2027-09-01', '2027-11-30'].map(seasonOf))
      .toEqual(['summer', 'summer', 'autumn', 'winter', 'winter', 'spring', 'spring'])
    expect(seasonsLine({})).toBe('')
    expect(seasonsLine({ seasons: ['winter'] })).toBe('Winter')
    expect(seasonsLine({ seasons: ['spring', 'summer', 'autumn'] })).toBe('Summer, autumn and spring')
    expect(seasonsLine({ seasons: ['summer', 'autumn', 'winter', 'spring'] })).toBe('')
  })
  it('marks a meal, and no seasons means all year', () => {
    const d = mark(sampleData(), 'spag', 'winter', 'autumn')
    expect(meal(d, 'spag').seasons).toEqual(['autumn', 'winter'])
    expect([suits(meal(d, 'spag'), 'winter'), suits(meal(d, 'spag'), 'summer'), suits(meal(d, 'fish'), 'summer')]).toEqual([true, false, true])
    expect('seasons' in meal(mark(d, 'spag'), 'spag')).toBe(false)
    expect(() => mark(d, 'gone', 'winter')).toThrow()
    expect(inSeasonFirst(d.meals, 'summer').at(-1)?.id).toBe('spag')
  })
  it('makes a version for one season, and leaves the meal for the others', () => {
    const before = sampleData()
    const old = meal(before, 'spag')
    const ids = old.ingredients.map((_, i) => 'n' + i)
    const d = copyForSeason(before, 'spag', 'summer', NOW, 'copy', ids)
    expect(meal(d, 'copy')).toMatchObject({ name: old.name + ' (summer)', seasons: ['summer'] })
    expect(meal(d, 'copy').ingredients.map((i) => i.id)).toEqual(ids)
    expect(meal(d, 'copy').ingredients.map((i) => i.name)).toEqual(old.ingredients.map((i) => i.name))
    expect(meal(d, 'spag').seasons).toEqual(['autumn', 'winter', 'spring'])
    expect(versionsLeft(d, meal(d, 'spag'))).toEqual(['autumn', 'winter', 'spring'])
    expect(versionsLeft(d, meal(d, 'copy'))).toEqual(['autumn', 'winter', 'spring'])
    const again = copyForSeason(d, 'copy', 'winter', NOW, 'c2', ids)
    expect(meal(again, 'c2').name).toBe(old.name + ' (winter)')
    expect(meal(again, 'copy').seasons).toEqual(['summer'])
    expect(() => copyForSeason(d, 'spag', 'summer', NOW, 'c3', ids)).toThrow()
  })
  it('a varied week uses meals for other seasons only when nothing else is left', () => {
    const d = mark(sampleData(), 'spag', 'winter')
    const order = (s: Season) => pickVaried(d.meals, [], s)
    expect(order('summer').at(-1)).toBe('spag')
    expect(order('summer')).toHaveLength(d.meals.length)
    expect(fillWeek({ ...d, weeks: [] }, new Date('2027-01-10T02:00:00Z')).weeks[0].mealIds.at(-1)).toBe('spag')
  })
  it('Gemini is told the season, and its ideas keep the seasons it gives', () => {
    expect(suggestPrompt('soup', 'winter', sampleData())).toContain('It is winter in Australia.')
    const found = parseSuggestReply(JSON.stringify([{ name: 'Pea soup', seasons: ['winter', 'monsoon'], ingredients: [{ name: 'Split peas' }] }, { name: 'Pie', ingredients: [{ name: 'Flour' }] }]), sampleData())!
    expect(found[0].seasons).toEqual(['winter'])
    expect('seasons' in found[1]).toBe(false)
    expect(meal(addSuggestedMeal(sampleData(), found[0], NOW, 'p', ['i']), 'p').seasons).toEqual(['winter'])
  })
  it('changing in bulk can mark seasons', () => {
    const d = sampleData()
    expect(bulkPrompt('mark them', d)).toContain('"kind": "setSeasons"')
    const [action, ...rest] = parseBulk('[{"kind":"setSeasons","meal":"spag","seasons":["winter"]},{"kind":"setSeasons","meal":"spag"},{"kind":"setSeasons","meal":"spag","seasons":["wet"]}]', d)
    expect(rest).toEqual([])
    expect(describeBulk(action, d)).toBe('Mark "' + meal(d, 'spag').name + '" for winter')
    expect(describeBulk({ kind: 'setSeasons', meal: 'spag', seasons: [] }, d)).toContain('for all year')
    const [added] = parseBulk('[{"kind":"addMeal","name":"Pea soup","ingredients":[],"seasons":["winter"]}]', d)
    expect(describeBulk(added, d)).toBe('Add the meal "Pea soup" with 0 ingredients, for winter')
    expect(meal(applyBulk(d, [added], () => 'new', NOW), 'new').seasons).toEqual(['winter'])
    expect(meal(applyBulk(d, [action], () => 'x', NOW), 'spag').seasons).toEqual(['winter'])
  })
  it('a file keeps the seasons, and one with an unknown season is refused', () => {
    const d = mark(sampleData(), 'spag', 'winter')
    expect(parseJson(exportJson(d))).toEqual(d)
    expect(() => parseJson(exportJson(d).replace('"winter"', '"monsoon"'))).toThrow()
  })
})
