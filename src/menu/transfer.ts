import { AISLES, FREEZER_KINDS, MAX_AHEAD, MAX_DAYS, MAX_SHOP_DAYS, MenuError, RECIPE_LEVELS, SEASONS, SLOTS, type Extra, type FreezerItem, type Likes, type Meal, type MenuData, type Planned, type Prefs, type SavedWeek, type Shop, type Week } from './types.ts'
import { tidyBatches } from './batches.ts'
import { isValidDate } from '../shared/dates.ts'
import { mergeRecords } from '../shared/records.ts'
import { isNutrition } from './nutrition.ts'
import { oneOfEach } from './sameExtras.ts'
import { joinWeeks } from './weekChanges.ts'
import { isSavedPage, type SavedPage } from '../shared/savedPages.ts'

export const BAD_BACKUP = 'This file is not a Menu planner backup.'

/** What came back from a backup. */
export interface Restored {
  meals: number
  snacks: number
}

export function exportJson(data: MenuData): string {
  return JSON.stringify(data, null, 2)
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isStrings(value: unknown): boolean {
  return Array.isArray(value) && value.every((v) => typeof v === 'string')
}

function isRecord(r: Record<string, unknown>): boolean {
  return typeof r.id === 'string' && typeof r.updatedAt === 'string' && (r.deleted === undefined || typeof r.deleted === 'boolean')
}

function isIngredient(i: unknown): boolean {
  return isObject(i) && typeof i.id === 'string' && typeof i.name === 'string'
    && typeof i.amount === 'string' && typeof i.shop === 'string' && AISLES.some((a) => a === i.aisle)
    && (i.checkDate === undefined || typeof i.checkDate === 'boolean')
}

const isWhole = (value: unknown, least: number, most = Infinity): boolean => typeof value === 'number' && Number.isInteger(value) && value >= least && value <= most

const areSlots = (value: unknown): boolean => Array.isArray(value) && value.every((s) => SLOTS.some((known) => known === s))

function isMeal(value: unknown): boolean {
  if (!isObject(value) || !isRecord(value) || typeof value.name !== 'string' || !Array.isArray(value.ingredients)) return false
  if (value.recipe !== undefined && typeof value.recipe !== 'string') return false
  if (value.serves !== undefined && (typeof value.serves !== 'number' || value.serves < 1 || !Number.isInteger(value.serves))) return false
  if (value.cookFor !== undefined && (typeof value.cookFor !== 'number' || value.cookFor < 1 || !Number.isInteger(value.cookFor))) return false
  if (value.minutes !== undefined && (typeof value.minutes !== 'number' || value.minutes < 1 || !Number.isInteger(value.minutes))) return false
  if (value.nutrition !== undefined && !isNutrition(value.nutrition)) return false
  if (value.tags !== undefined && (!Array.isArray(value.tags) || !value.tags.every((t) => typeof t === 'string'))) return false
  if (value.favourite !== undefined && typeof value.favourite !== 'boolean') return false
  if (value.inactive !== undefined && typeof value.inactive !== 'boolean') return false
  if (value.seasons !== undefined && (!Array.isArray(value.seasons) || !value.seasons.every((s) => SEASONS.some((known) => known === s)))) return false
  if (value.slots !== undefined && !areSlots(value.slots)) return false
  return value.ingredients.every(isIngredient)
}

function isFreezerItem(value: unknown): boolean {
  return isObject(value) && isRecord(value) && typeof value.name === 'string' && FREEZER_KINDS.some((k) => k === value.kind)
    && Array.isArray(value.ingredients) && value.ingredients.every(isIngredient) && (value.recipe === undefined || typeof value.recipe === 'string')
    && isWhole(value.makes, 1, 200) && isWhole(value.low, 0, 99) && isWhole(value.months, 1, 24) && (value.toMake === undefined || typeof value.toMake === 'boolean')
    && Array.isArray(value.batches) && value.batches.every((b: unknown) => isObject(b) && typeof b.made === 'string' && isValidDate(b.made) && isWhole(b.left, 1))
}

function isSize(value: unknown): boolean {
  return isObject(value) && areSlots(value.slots) && (value.days === undefined || isWhole(value.days, 1, MAX_DAYS))
    && (value.counts === undefined || (isObject(value.counts) && Object.entries(value.counts).every(([slot, n]) => areSlots([slot]) && isWhole(n, 1, MAX_DAYS))))
}

/** Numbers of days by name. */
const areCounts = (value: unknown): boolean => isObject(value) && Object.values(value).every((n) => isWhole(n, 0, MAX_DAYS))

const areTexts = (value: unknown): boolean => isObject(value) && Object.values(value).every((v) => typeof v === 'string')

const hasLists = (value: Record<string, unknown>): boolean => isStrings(value.mealIds) && [value.breakfastIds, value.lunchIds].every((ids) => ids === undefined || isStrings(ids))

function isSavedWeek(value: unknown): boolean {
  return isObject(value) && isRecord(value) && typeof value.name === 'string' && hasLists(value)
}

function isWeek(value: unknown): boolean {
  if (!isObject(value) || !isRecord(value) || typeof value.start !== 'string' || !hasLists(value)) return false
  if (value.have !== undefined && !isStrings(value.have)) return false
  if (value.extras !== undefined && !isStrings(value.extras)) return false
  if (value.changed !== undefined && !areTexts(value.changed)) return false
  if (value.haveDays !== undefined && !areCounts(value.haveDays)) return false
  if ((value.begun !== undefined && value.begun !== true) || (value.size !== undefined && !isSize(value.size))) return false
  return areTexts(value.bestBefore) && typeof value.byHand === 'boolean'
}

function isExtra(value: unknown): boolean {
  return isObject(value) && isRecord(value) && typeof value.name === 'string' && typeof value.shop === 'string' && AISLES.some((a) => a === value.aisle)
}

function isShop(value: unknown): boolean {
  return isObject(value) && isRecord(value) && typeof value.name === 'string' && typeof value.order === 'number' && Number.isInteger(value.order)
}

function isPrefs(value: unknown): boolean {
  return isObject(value) && isRecord(value) && isStrings(value.avoid) && isStrings(value.allergies) && RECIPE_LEVELS.some((l) => l === value.level)
}

function isPlanned(value: unknown): boolean {
  return isObject(value) && isRecord(value) && isSize(value)
    && (value.ahead === undefined || isWhole(value.ahead, 0, MAX_AHEAD)) && (value.shopDays === undefined || isWhole(value.shopDays, 1, MAX_SHOP_DAYS))
}

function isLikes(value: unknown): boolean {
  return isObject(value) && isRecord(value) && typeof value.text === 'string'
}

export function parseJson(text: string): MenuData {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new MenuError(BAD_BACKUP)
  }
  if (!isObject(parsed) || parsed.version !== 1 || !Array.isArray(parsed.meals) || !Array.isArray(parsed.weeks)) throw new MenuError(BAD_BACKUP)
  if (!parsed.meals.every(isMeal) || !parsed.weeks.every(isWeek)) throw new MenuError(BAD_BACKUP)
  const data: MenuData = { version: 1, meals: parsed.meals as Meal[], weeks: parsed.weeks as Week[] }
  if (parsed.prefs !== undefined) {
    if (!Array.isArray(parsed.prefs) || !parsed.prefs.every(isPrefs)) throw new MenuError(BAD_BACKUP)
    data.prefs = parsed.prefs as Prefs[]
  }
  if (parsed.likes !== undefined) {
    if (!Array.isArray(parsed.likes) || !parsed.likes.every(isLikes)) throw new MenuError(BAD_BACKUP)
    data.likes = parsed.likes as Likes[]
  }
  if (parsed.planned !== undefined) {
    if (!Array.isArray(parsed.planned) || !parsed.planned.every(isPlanned)) throw new MenuError(BAD_BACKUP)
    data.planned = parsed.planned as Planned[]
  }
  if (parsed.savedWeeks !== undefined) {
    if (!Array.isArray(parsed.savedWeeks) || !parsed.savedWeeks.every(isSavedWeek)) throw new MenuError(BAD_BACKUP)
    data.savedWeeks = parsed.savedWeeks as SavedWeek[]
  }
  if (parsed.extras !== undefined) {
    if (!Array.isArray(parsed.extras) || !parsed.extras.every(isExtra)) throw new MenuError(BAD_BACKUP)
    data.extras = parsed.extras as Extra[]
  }
  if (parsed.freezer !== undefined) {
    if (!Array.isArray(parsed.freezer) || !parsed.freezer.every(isFreezerItem)) throw new MenuError(BAD_BACKUP)
    data.freezer = (parsed.freezer as FreezerItem[]).map((i) => ({ ...i, batches: tidyBatches(i.batches) }))
  }
  if (parsed.shops !== undefined) {
    if (!Array.isArray(parsed.shops) || !parsed.shops.every(isShop)) throw new MenuError(BAD_BACKUP)
    data.shops = parsed.shops as Shop[]
  }
  if (parsed.pages !== undefined) {
    if (!Array.isArray(parsed.pages) || !parsed.pages.every(isSavedPage)) throw new MenuError(BAD_BACKUP)
    data.pages = parsed.pages as SavedPage[]
  }
  return data
}

export function mergeData(mine: MenuData, theirs: MenuData): MenuData {
  const merged: MenuData = { version: 1, meals: mergeRecords(mine.meals, theirs.meals), weeks: joinWeeks(mine.weeks, theirs.weeks) }
  if (mine.prefs !== undefined || theirs.prefs !== undefined) merged.prefs = mergeRecords(mine.prefs ?? [], theirs.prefs ?? [])
  if (mine.likes !== undefined || theirs.likes !== undefined) merged.likes = mergeRecords(mine.likes ?? [], theirs.likes ?? [])
  if (mine.planned !== undefined || theirs.planned !== undefined) merged.planned = mergeRecords(mine.planned ?? [], theirs.planned ?? [])
  if (mine.savedWeeks !== undefined || theirs.savedWeeks !== undefined) merged.savedWeeks = mergeRecords(mine.savedWeeks ?? [], theirs.savedWeeks ?? [])
  if (mine.extras !== undefined || theirs.extras !== undefined) merged.extras = mergeRecords(mine.extras ?? [], theirs.extras ?? [])
  if (mine.freezer !== undefined || theirs.freezer !== undefined) merged.freezer = mergeRecords(mine.freezer ?? [], theirs.freezer ?? [])
  if (mine.shops !== undefined || theirs.shops !== undefined) merged.shops = mergeRecords(mine.shops ?? [], theirs.shops ?? [])
  if (mine.pages !== undefined || theirs.pages !== undefined) merged.pages = mergeRecords(mine.pages ?? [], theirs.pages ?? [])
  return oneOfEach(merged)
}
