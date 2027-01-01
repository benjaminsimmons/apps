/** Weeks of meals kept under a name, to pick again ("Menu planner: save a week's meals as a week plan, and choose a saved plan for a new week"). */
import { todayString } from '../shared/dates.ts'
import { live, touch } from '../shared/records.ts'
import { isActive } from './active.ts'
import { SLOT_LABELS, SLOT_PLURALS, mealLimit, planSize, plannedSlots } from './slots.ts'
import { MAX_DAYS, MenuError, SLOTS, type MenuData, type SavedWeek } from './types.ts'
import { currentWeek } from './currentWeek.ts'
import { newWeek, putWeek, slotMeals } from './week.ts'
import { idsIn, withIds } from './weekLists.ts'
import { andList } from './words.ts'

export const SAVED_BLANK = 'Type a name for the saved week.'
export const SAVED_SAME = 'You already have a saved week with this name.'
export const SAVED_GONE = 'This saved week is not there any more.'
export const NOTHING_PICKED = 'Pick some meals first, then save the week.'
export const NONE_LEFT = 'None of the meals in this saved week are in use any more.'
export const NOT_PLANNED = 'This saved week is only for meals you do not plan now. Tick them under "How you plan and shop" in Settings first.'

/** A saved week as the page shows it. */
export interface SavedWeekRow {
  id: string
  name: string
  /** What is in it, such as `7 dinners and 5 lunches`. */
  line: string
  /** Meals in it that are deleted or inactive, by name, so they are left out when it is used. */
  leftOut: string[]
  /** Said when it has more meals than this plan has room for; `''` when they fit. */
  tooMany: string
}

export function liveSavedWeeks(data: MenuData): SavedWeek[] {
  return live(data.savedWeeks ?? []).sort((a, b) => a.name.localeCompare(b.name))
}

/** The ids that can still be picked, at most a plan's worth. */
function usable(data: MenuData, ids: string[]): string[] {
  const active = new Set(live(data.meals).filter(isActive).map((m) => m.id))
  return ids.filter((id) => active.has(id)).slice(0, MAX_DAYS)
}

function tooMany(data: MenuData, saved: SavedWeek): string {
  const over = plannedSlots(data).filter((slot) => usable(data, idsIn(saved, slot)).length > mealLimit(planSize(data), slot))
  return over.length === 0 ? '' : 'There is room for only the first ' + andList(over.map((slot) => { const n = mealLimit(planSize(data), slot); return n + ' ' + (n === 1 ? slot : SLOT_PLURALS[slot]) })) + '.'
}

export function savedWeekRows(data: MenuData): SavedWeekRow[] {
  return liveSavedWeeks(data).map((w) => {
    const all = SLOTS.flatMap((slot) => idsIn(w, slot))
    const fit = new Set(SLOTS.flatMap((slot) => usable(data, idsIn(w, slot))))
    const counts = SLOTS.flatMap((slot) => {
      const n = usable(data, idsIn(w, slot)).length
      return n === 0 ? [] : [n + ' ' + (n === 1 ? SLOT_LABELS[slot].toLowerCase() : SLOT_PLURALS[slot])]
    })
    const gone = [...new Set(all)].filter((id) => !fit.has(id))
    return { id: w.id, name: w.name, line: counts.length === 0 ? 'No meals left' : andList(counts), leftOut: gone.map((id) => data.meals.find((m) => m.id === id)?.name ?? 'a deleted meal'), tooMany: tooMany(data, w) }
  })
}

function needSaved(data: MenuData, id: string): SavedWeek {
  const found = live(data.savedWeeks ?? []).find((w) => w.id === id)
  if (found === undefined) throw new MenuError(SAVED_GONE)
  return found
}

function nameFor(data: MenuData, name: string, id: string): string {
  const typed = name.trim()
  if (typed === '') throw new MenuError(SAVED_BLANK)
  if (live(data.savedWeeks ?? []).some((w) => w.id !== id && w.name.toLowerCase() === typed.toLowerCase())) throw new MenuError(SAVED_SAME)
  return typed
}

/** The saved week with this week's meals, for each meal of the day that is planned; any other it has stay. */
function withPicked(data: MenuData, saved: SavedWeek): SavedWeek {
  const slots = plannedSlots(data)
  if (slots.every((slot) => slotMeals(data, slot).length === 0)) throw new MenuError(NOTHING_PICKED)
  return slots.reduce((next, slot) => withIds(next, slot, slotMeals(data, slot).map((m) => m.id)), saved)
}

const replaced = (data: MenuData, saved: SavedWeek): MenuData => ({ ...data, savedWeeks: data.savedWeeks?.map((w) => (w.id === saved.id ? saved : w)) })

/** Keeps this week's picked meals, in their order, under a name. */
export function saveWeek(data: MenuData, name: string, now: Date, id: string): MenuData {
  const saved = withPicked(data, { id, updatedAt: now.toISOString(), name: nameFor(data, name, id), mealIds: [] })
  return { ...data, savedWeeks: [...(data.savedWeeks ?? []), saved] }
}

/** Puts this week's meals in a saved week, in place of what it had. */
export function updateSavedWeek(data: MenuData, id: string, now: Date): MenuData {
  return replaced(data, touch(withPicked(data, needSaved(data, id)), now))
}

export function renameSavedWeek(data: MenuData, id: string, name: string, now: Date): MenuData {
  return replaced(data, touch({ ...needSaved(data, id), name: nameFor(data, name, id) }, now))
}

export function deleteSavedWeek(data: MenuData, id: string, now: Date): MenuData {
  return replaced(data, touch({ ...needSaved(data, id), deleted: true }, now))
}

/** Picks a saved week's meals, as many as this plan has room for. A meal of the day the saved week has none for stays as it is. */
export function pickSavedWeek(data: MenuData, id: string, now: Date): MenuData {
  const saved = needSaved(data, id)
  const slots = SLOTS.filter((slot) => usable(data, idsIn(saved, slot)).length > 0)
  if (slots.length === 0) throw new MenuError(NONE_LEFT)
  const planned = plannedSlots(data)
  if (!slots.some((slot) => planned.includes(slot))) throw new MenuError(NOT_PLANNED)
  const week = currentWeek(data) ?? newWeek(todayString(now), now)
  const size = planSize(data)
  return putWeek(data, slots.reduce((next, slot) => withIds(next, slot, usable(data, idsIn(saved, slot)).slice(0, mealLimit(size, slot))), week), now)
}
