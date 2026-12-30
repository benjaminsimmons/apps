import { MenuError, WEEK_ID, type Aisle, type Extra, type MenuData, type Week } from './types.ts'
import { byName, live } from '../shared/records.ts'
import { todayString } from '../shared/dates.ts'
import { currentWeek, startWeek } from './week.ts'

export interface ExtraInput {
  name: string
  /** `''` when any shop will do. */
  shop: string
  aisle: Aisle
}

export const EXTRA_NAME = 'Give the item a name.'
export const EXTRA_TAKEN = 'There is already an extra item with that name.'
export const NO_EXTRA = 'That item no longer exists.'
export const NO_WEEK = 'Start a week under Pick meals first.'
export const EXTRA_NAME_MAX = 60

/** The saved extra items that are not deleted, by name. */
export function liveExtras(data: MenuData): Extra[] {
  return [...live(data.extras ?? [])].sort(byName)
}

function clean(input: ExtraInput): ExtraInput {
  const name = input.name.trim().slice(0, EXTRA_NAME_MAX)
  if (name === '') throw new MenuError(EXTRA_NAME)
  return { name, shop: input.shop.trim(), aisle: input.aisle }
}

function findByName(data: MenuData, name: string): Extra | undefined {
  const key = name.trim().toLowerCase()
  return liveExtras(data).find((e) => e.name.toLowerCase() === key)
}

export function addExtra(data: MenuData, input: ExtraInput, now: Date, id: string): MenuData {
  const tidy = clean(input)
  if (findByName(data, tidy.name) !== undefined) throw new MenuError(EXTRA_TAKEN)
  const extra: Extra = { id, updatedAt: now.toISOString(), ...tidy }
  return { ...data, extras: [...(data.extras ?? []), extra] }
}

export function updateExtra(data: MenuData, id: string, input: ExtraInput, now: Date): MenuData {
  if (liveExtras(data).find((e) => e.id === id) === undefined) throw new MenuError(NO_EXTRA)
  const tidy = clean(input)
  const same = findByName(data, tidy.name)
  if (same !== undefined && same.id !== id) throw new MenuError(EXTRA_TAKEN)
  const extras = (data.extras ?? []).map((e) => (e.id === id ? { ...e, ...tidy, updatedAt: now.toISOString() } : e))
  return { ...data, extras }
}

export function deleteExtra(data: MenuData, id: string, now: Date): MenuData {
  if (liveExtras(data).find((e) => e.id === id) === undefined) throw new MenuError(NO_EXTRA)
  const extras = (data.extras ?? []).map((e) => (e.id === id ? { ...e, deleted: true, updatedAt: now.toISOString() } : e))
  return { ...data, extras }
}

function changeWeek(data: MenuData, now: Date, change: (week: Week) => Week): MenuData {
  const week = currentWeek(data)
  if (week === null) throw new MenuError(NO_WEEK)
  const next: Week = { ...change(week), updatedAt: now.toISOString() }
  return { ...data, weeks: data.weeks.map((w) => (w.id === WEEK_ID && w.deleted !== true ? next : w)) }
}

/** Puts an item on this week's list by name: a saved one, or a new one saved first with the shop and aisle given (and the id given). */
export function addExtraToWeek(data: MenuData, input: ExtraInput, now: Date, id: string): MenuData {
  const tidy = clean(input)
  const found = findByName(data, tidy.name)
  const extraId = found === undefined ? id : found.id
  const withExtra = found === undefined ? addExtra(data, tidy, now, id) : data
  return changeWeek(withExtra, now, (w) => ((w.extras ?? []).includes(extraId) ? w : { ...w, extras: [...(w.extras ?? []), extraId] }))
}

export function removeExtraFromWeek(data: MenuData, extraId: string, now: Date): MenuData {
  return changeWeek(data, now, (w) => ({ ...w, extras: (w.extras ?? []).filter((x) => x !== extraId) }))
}

/** Ticks a shopping list item off (by `ingredientKey(name)`), as bought or already at home, or puts it back on the list. */
export function toggleHave(data: MenuData, key: string, now: Date): MenuData {
  // A batch planned for the freezer can be on the list with no week, such as after a restore, so one starts.
  const withWeek = currentWeek(data) === null ? startWeek(data, todayString(now), now) : data
  return changeWeek(withWeek, now, (w) => {
    const have = w.have ?? []
    return { ...w, have: have.includes(key) ? have.filter((k) => k !== key) : [...have, key] }
  })
}
