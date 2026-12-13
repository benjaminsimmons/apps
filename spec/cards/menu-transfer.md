# menu transfer.ts

**File:** `src/menu/transfer.ts`
**Tests:** `tests/menu-transfer.test.ts`
**Depends on:** `src/shared/records.ts`, `src/menu/types.ts`

## Purpose
The Menu planner's backup file: writing every meal and the week out as one JSON file, reading it back with a full
check, and merging two copies so nothing is lost.

## Interface
```ts
import type { MenuData } from './types.ts'

export const BAD_BACKUP = 'This file is not a Menu planner backup.'

export function exportJson(data: MenuData): string
export function parseJson(text: string): MenuData
export function mergeData(mine: MenuData, theirs: MenuData): MenuData
```

## Rules
- **export**: `exportJson(data)` is `JSON.stringify(data, null, 2)`.
- **parse**: `parseJson` gives `{ version: 1, meals, weeks }` from the file, keeping each record as it is, plus `prefs` when the file has it (a file without `prefs` gives an object without the key).
- **parse-check**: `parseJson` throws `new MenuError(BAD_BACKUP)` when the text is not JSON; when it is not an object with `version` equal to `1` and array `meals` and `weeks`; or when any record is wrong. A meal needs string `id`, `name` and `updatedAt` and an array `ingredients`, each an object with string `id`, `name`, `amount` and `shop` and an `aisle` in `AISLES`. A week needs string `id`, `start` and `updatedAt`, an array `mealIds` of strings, an object `bestBefore` (not null, not an array) whose values are all strings, and boolean `byHand`. `prefs`, when present, must be an array of records each with string `id` and `updatedAt`, arrays `avoid` and `allergies` of strings, and a `level` in `RECIPE_LEVELS` (checked with `RECIPE_LEVELS.some((l) => l === p.level)`). `deleted`, when present, must be boolean.
- **optional-fields**: a meal's `recipe`, `serves`, `minutes` and `tags` may be left out; when present they must have the right kind, or the file is refused with `BAD_BACKUP`: `recipe` a string, `serves` and `minutes` whole numbers from 1, `tags` an array of strings. They are kept as written, and exported as they are.
- **no-any**: never write `any` (lint fails on it). Read the parsed file as `unknown` and narrow it; cast checked values with the real types, for example `obj.meals as Meal[]` and `obj.weeks as Week[]`, and check an aisle with exactly `AISLES.some((a) => a === i.aisle)`, never `AISLES.includes(...)` (which does not typecheck on a string).
- **round-trip**: `parseJson(exportJson(data))` equals `data`.
- **merge**: `mergeData(mine, theirs)` is `{ version: 1, meals: mergeRecords(mine.meals, theirs.meals), weeks: mergeRecords(mine.weeks, theirs.weeks) }`, plus `prefs: mergeRecords(mine.prefs ?? [], theirs.prefs ?? [])` when either side has `prefs`.
- **prefs**: food preferences travel in the backup and merge across devices like meals (#274 (Menu planner: food preferences, allergies and recipe level, passed to Gemini)).

## Shape
The whole file, exactly:
```ts
import { AISLES, MenuError, RECIPE_LEVELS, type Meal, type MenuData, type Prefs, type Week } from './types.ts'
import { mergeRecords } from '../shared/records.ts'

export const BAD_BACKUP = 'This file is not a Menu planner backup.'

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

function isMeal(value: unknown): boolean {
  if (!isObject(value) || !isRecord(value) || typeof value.name !== 'string' || !Array.isArray(value.ingredients)) return false
  return value.ingredients.every((i: unknown) => isObject(i) && typeof i.id === 'string' && typeof i.name === 'string'
    && typeof i.amount === 'string' && typeof i.shop === 'string' && AISLES.some((a) => a === i.aisle))
}

function isWeek(value: unknown): boolean {
  if (!isObject(value) || !isRecord(value) || typeof value.start !== 'string' || !isStrings(value.mealIds)) return false
  const bestBefore = value.bestBefore
  return isObject(bestBefore) && Object.values(bestBefore).every((d) => typeof d === 'string') && typeof value.byHand === 'boolean'
}

function isPrefs(value: unknown): boolean {
  return isObject(value) && isRecord(value) && isStrings(value.avoid) && isStrings(value.allergies) && RECIPE_LEVELS.some((l) => l === value.level)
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
  return data
}

export function mergeData(mine: MenuData, theirs: MenuData): MenuData {
  const merged: MenuData = { version: 1, meals: mergeRecords(mine.meals, theirs.meals), weeks: mergeRecords(mine.weeks, theirs.weeks) }
  if (mine.prefs !== undefined || theirs.prefs !== undefined) merged.prefs = mergeRecords(mine.prefs ?? [], theirs.prefs ?? [])
  return merged
}
```

## Out of scope
Reading files from disk.
