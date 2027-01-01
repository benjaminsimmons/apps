// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { addExtraToWeek, toggleHave } from '../src/menu/extras.ts'
import { addMeal, deleteMeal } from '../src/menu/meals.ts'
import { savedWeekActions, type SavedWeekActions } from '../src/menu/savedWeekActions.ts'
import { NONE_LEFT, NOTHING_PICKED, NOT_PLANNED, SAVED_BLANK, SAVED_GONE, SAVED_SAME, deleteSavedWeek, pickSavedWeek, renameSavedWeek, saveWeek, savedWeekRows, updateSavedWeek } from '../src/menu/savedWeeks.ts'
import { SavedWeeks } from '../src/menu/SavedWeeks.tsx'
import { SHARE_MEALS } from '../src/menu/shareMeals.ts'
import { setPlanned } from '../src/menu/slots.ts'
import { exportJson, mergeData, parseJson } from '../src/menu/transfer.ts'
import { MenuError, emptyMenu, type MenuData } from '../src/menu/types.ts'
import type { Change } from '../src/menu/useMenu.ts'
import { currentWeek, startWeek, togglePick } from '../src/menu/week.ts'

const NOW = new Date('2027-01-03T09:00:00Z')
const LATER = new Date('2027-01-10T09:00:00Z')
function menu(...picked: string[]): MenuData {
  const meals = ['tacos', 'soup', 'pie', 'toast'].reduce((d, name) => addMeal(d, name, NOW, name), emptyMenu())
  return picked.reduce((d, id) => togglePick(d, id, NOW), startWeek(meals, '2027-01-04', NOW))
}
const saved = () => saveWeek(menu('soup', 'tacos'), ' Easy week ', NOW, 'easy')
const fails = (run: () => unknown, message: string) => expect(run).toThrow(new MenuError(message))

describe('saving a week', () => {
  it('keeps the meals in their order, and changing the week leaves it alone', () => {
    const d = togglePick(saved(), 'soup', NOW)
    expect(d.savedWeeks).toEqual([{ id: 'easy', updatedAt: NOW.toISOString(), name: 'Easy week', mealIds: ['soup', 'tacos'] }])
    expect(savedWeekRows(d)).toEqual([{ id: 'easy', name: 'Easy week', line: '2 dinners', leftOut: [] }])
  })
  it('needs a name of its own and some meals', () => {
    fails(() => saveWeek(saved(), '  ', NOW, 'b'), SAVED_BLANK)
    fails(() => saveWeek(saved(), 'easy WEEK', NOW, 'b'), SAVED_SAME)
    fails(() => saveWeek(menu(), 'Empty', NOW, 'b'), NOTHING_PICKED)
  })
  it('keeps lunches too, and only for the meals of the day that are planned', () => {
    const both = togglePick(setPlanned(menu('soup'), ['lunch', 'dinner'], NOW), 'toast', NOW, 'lunch')
    expect(savedWeekRows(saveWeek(both, 'Both', NOW, 'b'))[0].line).toBe('1 lunch and 1 dinner')
    expect(saveWeek(setPlanned(both, ['dinner'], NOW), 'Dinners', NOW, 'b').savedWeeks?.[0].lunchIds).toBeUndefined()
  })
  it('can be renamed, given this week\'s meals and deleted', () => {
    expect(renameSavedWeek(saved(), 'easy', 'Quick week', LATER).savedWeeks?.[0]).toMatchObject({ name: 'Quick week', updatedAt: LATER.toISOString() })
    expect(updateSavedWeek(togglePick(saved(), 'pie', NOW), 'easy', LATER).savedWeeks?.[0].mealIds).toEqual(['soup', 'tacos', 'pie'])
    const gone = deleteSavedWeek(saved(), 'easy', LATER)
    expect(savedWeekRows(gone)).toEqual([])
    fails(() => pickSavedWeek(gone, 'easy', LATER), SAVED_GONE)
  })
})

describe('using a saved week', () => {
  it('starts a new week with its meals and nothing else from the old one', () => {
    const old = addExtraToWeek(toggleHave(saved(), 'lime', NOW), { name: 'Milk', shop: '', aisle: 'dairy' }, NOW, 'milk')
    expect(currentWeek(pickSavedWeek(old, 'easy', LATER, '2027-01-11'))).toEqual({ id: 'this-week', updatedAt: LATER.toISOString(), start: '2027-01-11', mealIds: ['soup', 'tacos'], bestBefore: {}, byHand: false })
  })
  it('in this week, keeps the ticks, the extra items and the lunches it has none for', () => {
    let d = togglePick(setPlanned(saved(), ['lunch', 'dinner'], NOW), 'toast', NOW, 'lunch')
    d = addExtraToWeek(toggleHave(togglePick(d, 'pie', NOW), 'lime', NOW), { name: 'Milk', shop: '', aisle: 'dairy' }, NOW, 'milk')
    expect(currentWeek(pickSavedWeek(d, 'easy', LATER))).toMatchObject({ start: '2027-01-04', mealIds: ['soup', 'tacos'], lunchIds: ['toast'], have: ['lime'], extras: ['milk'] })
  })
  it('starts today when there is no week', () => {
    expect(currentWeek(pickSavedWeek({ ...saved(), weeks: [] }, 'easy', LATER))).toMatchObject({ mealIds: ['soup', 'tacos'] })
  })
  it('leaves out a deleted meal, and says which', () => {
    const d = deleteMeal(saved(), 'soup', NOW)
    expect(savedWeekRows(d)[0]).toMatchObject({ line: '1 dinner', leftOut: ['soup'] })
    expect(currentWeek(pickSavedWeek(d, 'easy', LATER))?.mealIds).toEqual(['tacos'])
    const none = deleteMeal(d, 'tacos', NOW)
    expect(savedWeekRows(none)[0].line).toBe('No meals left')
    fails(() => pickSavedWeek(none, 'easy', LATER), NONE_LEFT)
  })
})

it('picks at most seven, and says when its meals are not planned now', () => {
  const many = { ...saved(), savedWeeks: [{ id: 'many', updatedAt: NOW.toISOString(), name: 'Many', mealIds: Array<string>(9).fill('pie') }] }
  expect(savedWeekRows(many)[0]).toMatchObject({ line: '7 dinners', leftOut: [] })
  expect(currentWeek(pickSavedWeek(many, 'many', LATER))?.mealIds).toHaveLength(7)
  const lunches = saveWeek(togglePick(setPlanned(menu(), ['lunch'], NOW), 'toast', NOW, 'lunch'), 'Lunches', NOW, 'l')
  fails(() => pickSavedWeek(setPlanned(lunches, ['dinner'], NOW), 'l', LATER), NOT_PLANNED)
})

describe('saved weeks in the file and in sharing', () => {
  it('are kept in a backup and merged, and a file without them still opens', () => {
    expect(parseJson(exportJson(saved()))).toEqual(saved())
    expect(mergeData(menu('pie'), saved()).savedWeeks).toEqual(saved().savedWeeks)
    expect('savedWeeks' in parseJson(exportJson(menu()))).toBe(false)
    expect(() => parseJson(JSON.stringify({ ...menu(), savedWeeks: [{ id: 'a' }] }))).toThrow()
  })
  it('go with the shared week, with their meals', () => {
    const d = togglePick(togglePick(saved(), 'soup', NOW), 'tacos', NOW)
    const meal = (id: string) => SHARE_MEALS.keysOf('meals', d.meals.find((m) => m.id === id) ?? d.meals[0], d)
    expect(meal('soup')).toContain('week')
    expect(meal('pie')).toEqual(['pie'])
    expect(SHARE_MEALS.keysOf('savedWeeks', d.savedWeeks?.[0] ?? d.meals[0], d)).toEqual(['week'])
  })
})

describe('the Saved weeks box', () => {
  afterEach(() => { vi.restoreAllMocks() })
  const actions = (): SavedWeekActions => ({ save: vi.fn(() => true), update: vi.fn(() => true), rename: vi.fn(() => true), remove: vi.fn(() => true), pick: vi.fn(() => true) })
  const rows = [{ id: 'easy', name: 'Easy week', line: '2 dinners', leftOut: ['Pie'] }]
  it('is open when nothing is picked, and picks a saved week', async () => {
    const a = actions()
    const { container } = render(<SavedWeeks rows={rows} picked={false} actions={a} />)
    expect(container.querySelector('details')?.open).toBe(true)
    expect(screen.getByText('Left out, as no longer in use: Pie.')).toBeTruthy()
    expect(screen.queryByLabelText("Save this week's meals as")).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Use Easy week this week' }))
    expect(a.pick).toHaveBeenCalledWith('easy')
    expect(screen.getByRole('status').textContent).toContain('"Easy week" is picked')
  })
  it('asks before replacing what is picked', async () => {
    const a = actions()
    const ask = vi.spyOn(window, 'confirm').mockReturnValue(false)
    render(<SavedWeeks rows={rows} picked actions={a} />)
    await userEvent.click(screen.getByText('Saved weeks (1)'))
    await userEvent.click(screen.getByRole('button', { name: 'Use Easy week this week' }))
    expect(a.pick).not.toHaveBeenCalled()
    ask.mockReturnValue(true)
    await userEvent.click(screen.getByRole('button', { name: 'Use Easy week this week' }))
    expect(a.pick).toHaveBeenCalledTimes(1)
  })
  it('saves, renames, replaces and deletes', async () => {
    const a = actions()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    render(<SavedWeeks rows={rows} picked actions={a} />)
    await userEvent.click(screen.getByText('Saved weeks (1)'))
    await userEvent.type(screen.getByLabelText("Save this week's meals as"), 'Guests{Enter}')
    expect(a.save).toHaveBeenCalledWith('Guests')
    const change = () => userEvent.click(screen.getByRole('button', { name: 'Change Easy week' }))
    await change()
    await userEvent.type(screen.getByLabelText('Name'), ' two')
    await userEvent.click(screen.getByRole('button', { name: 'Rename' }))
    expect(a.rename).toHaveBeenCalledWith('easy', 'Easy week two')
    await change()
    await userEvent.click(screen.getByRole('button', { name: "Replace with this week's meals" }))
    expect(a.update).toHaveBeenCalledWith('easy')
    await change()
    await userEvent.click(screen.getByRole('button', { name: 'Delete Easy week' }))
    expect(a.remove).toHaveBeenCalledWith('easy')
  })
})

it('the actions make each change', () => {
  let data = menu('soup', 'tacos')
  const a = savedWeekActions((change: Change) => { data = change(data, NOW); return true }, () => 'w1')
  a.save('Easy'); a.rename('w1', 'Easier'); a.update('w1'); a.pick('w1', '2027-01-11')
  expect(data.savedWeeks?.[0].name).toBe('Easier')
  expect(currentWeek(data)?.start).toBe('2027-01-11')
  a.remove('w1')
  expect(savedWeekRows(data)).toEqual([])
})
