import { describe, expect, it } from 'vitest'
import { EXTRA_NAME, EXTRA_NAME_MAX, EXTRA_TAKEN, NO_EXTRA, NO_WEEK, addExtra, addExtraToWeek, deleteExtra, liveExtras, removeExtraFromWeek, updateExtra } from '../src/menu/extras.ts'
import { toggleHave } from '../src/menu/tickOff.ts'
import { startWeek } from '../src/menu/week.ts'
import { MenuError, type Extra, type MenuData } from '../src/menu/types.ts'
import { NOW, sampleData } from './menu-fixtures.ts'

const AT = NOW.toISOString()
const milk = { name: ' Milk ', shop: ' ALDI ', aisle: 'dairy' as const }
const throwsMsg = (fn: () => unknown, message: string): void => {
  try { fn() } catch (e) { expect(e instanceof MenuError).toBe(true); expect((e as Error).message).toBe(message); return }
  throw new Error('expected ' + message)
}

describe('menu extras', () => {
  it('add and list', () => {
    expect(liveExtras(sampleData())).toEqual([])
    let d = addExtra(sampleData(), milk, NOW, 'e1')
    d = addExtra(d, { name: 'Bread', shop: '', aisle: 'bakery' }, NOW, 'e2')
    expect(d.extras?.[0]).toEqual({ id: 'e1', updatedAt: AT, name: 'Milk', shop: 'ALDI', aisle: 'dairy' })
    expect(liveExtras(d).map((e: Extra) => e.name)).toEqual(['Bread', 'Milk'])
    expect('extras' in sampleData()).toBe(false)
  })
  it('clean and names', () => {
    throwsMsg(() => addExtra(sampleData(), { ...milk, name: '   ' }, NOW, 'e1'), EXTRA_NAME)
    expect(addExtra(sampleData(), { ...milk, name: 'x'.repeat(80) }, NOW, 'e1').extras?.[0].name).toHaveLength(EXTRA_NAME_MAX)
    const d = addExtra(sampleData(), milk, NOW, 'e1')
    throwsMsg(() => addExtra(d, { ...milk, name: 'MILK' }, NOW, 'e2'), EXTRA_TAKEN)
  })
  it('update and delete', () => {
    let d = addExtra(addExtra(sampleData(), milk, NOW, 'e1'), { name: 'Eggs', shop: '', aisle: 'dairy' }, NOW, 'e2')
    d = updateExtra(d, 'e1', { name: 'Oat milk', shop: 'Coles', aisle: 'dairy' }, NOW)
    expect(d.extras?.[0]).toMatchObject({ name: 'Oat milk', shop: 'Coles' })
    expect(updateExtra(d, 'e1', { name: 'oat milk', shop: '', aisle: 'dairy' }, NOW).extras?.[0].name).toBe('oat milk')
    throwsMsg(() => updateExtra(d, 'e1', { name: 'eggs', shop: '', aisle: 'dairy' }, NOW), EXTRA_TAKEN)
    d = deleteExtra(d, 'e2', NOW)
    expect(d.extras?.[1]).toMatchObject({ id: 'e2', deleted: true, updatedAt: AT })
    expect(liveExtras(d).map((e: Extra) => e.id)).toEqual(['e1'])
    throwsMsg(() => deleteExtra(d, 'e2', NOW), NO_EXTRA)
    throwsMsg(() => updateExtra(d, 'gone', milk, NOW), NO_EXTRA)
  })
  it('week', () => {
    let d: MenuData = addExtra(sampleData(), milk, NOW, 'e1')
    d = addExtraToWeek(d, { name: 'milk', shop: '', aisle: 'other' }, NOW, 'unused')
    expect(d.extras).toHaveLength(1)
    expect(d.weeks[0].extras).toEqual(['e1'])
    expect(d.weeks[0].updatedAt).toBe(AT)
    d = addExtraToWeek(d, { name: 'Milk', shop: '', aisle: 'other' }, NOW, 'unused')
    expect(d.weeks[0].extras).toEqual(['e1'])
    d = addExtraToWeek(d, { name: 'Toilet paper', shop: 'Coles', aisle: 'other' }, NOW, 'e9')
    expect(d.extras?.[1]).toEqual({ id: 'e9', updatedAt: AT, name: 'Toilet paper', shop: 'Coles', aisle: 'other' })
    expect(d.weeks[0].extras).toEqual(['e1', 'e9'])
    d = removeExtraFromWeek(d, 'e1', NOW)
    expect(d.weeks[0].extras).toEqual(['e9'])
    d = toggleHave(d, 'rice', NOW)
    expect(d.weeks[0].have).toEqual(['rice'])
    expect(toggleHave(d, 'rice', NOW).weeks[0].have).toEqual([])
    const fresh = startWeek(d, '2027-01-11', NOW)
    expect(fresh.weeks.find((w) => w.deleted !== true)?.have).toBeUndefined()
    expect(fresh.weeks.find((w) => w.deleted !== true)?.extras).toBeUndefined()
  })
  it('week: none started', () => {
    const d = { ...sampleData(), weeks: [] }
    throwsMsg(() => addExtraToWeek(d, milk, NOW, 'e1'), NO_WEEK)
    expect(toggleHave(d, 'rice', NOW).weeks[0]).toMatchObject({ mealIds: [], have: ['rice'] })
    throwsMsg(() => removeExtraFromWeek(d, 'e1', NOW), NO_WEEK)
  })
})
