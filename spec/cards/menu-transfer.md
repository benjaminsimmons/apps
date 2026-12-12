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
- **parse**: `parseJson` gives `{ version: 1, meals, weeks }` from the file, keeping each record as it is.
- **parse-check**: `parseJson` throws `new MenuError(BAD_BACKUP)` when the text is not JSON; when it is not an object with `version` equal to `1` and array `meals` and `weeks`; or when any record is wrong. A meal needs string `id`, `name` and `updatedAt` and an array `ingredients`, each an object with string `id`, `name`, `amount` and `shop` and an `aisle` in `AISLES`. A week needs string `id`, `start` and `updatedAt`, an array `mealIds` of strings, an object `bestBefore` (not null, not an array) whose values are all strings, and boolean `byHand`. `deleted`, when present, must be boolean.
- **no-any**: never write `any` (lint fails on it). Read the parsed file as `unknown` and narrow it; cast checked values with the real types, for example `obj.meals as Meal[]` and `obj.weeks as Week[]`, and check an aisle with exactly `AISLES.some((a) => a === i.aisle)`, never `AISLES.includes(...)` (which does not typecheck on a string).
- **round-trip**: `parseJson(exportJson(data))` equals `data`.
- **merge**: `mergeData(mine, theirs)` is `{ version: 1, meals: mergeRecords(mine.meals, theirs.meals), weeks: mergeRecords(mine.weeks, theirs.weeks) }`.

## Out of scope
Reading files from disk.
