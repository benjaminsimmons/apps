# trip transfer.ts

**File:** `src/trip/transfer.ts`
**Tests:** `tests/trip-transfer.test.ts`
**Depends on:** `src/shared/records.ts`, `src/trip/types.ts`, `src/shared/savedPages.ts`

## Purpose
The Trip planner's backup file: writing every trip out as one JSON file, reading it back with a full check,
and merging two copies so nothing is lost.

## Interface
```ts
import type { TripData } from './types.ts'

export const BAD_BACKUP = 'This file is not a Trip planner backup.'

export function exportJson(data: TripData): string
export function parseJson(text: string): TripData
export function mergeData(mine: TripData, theirs: TripData): TripData
```

## Rules
- **export**: `exportJson(data)` is `JSON.stringify(data, null, 2)`.
- **parse**: `parseJson` gives `{ version: 1, trips, bookings, todos }` from the file, keeping each record as it is, plus `pages` when the file has it (a file without it gives an object without that key); other keys are ignored. After the checks it builds `const data: TripData = { version: 1, trips: obj.trips as Trip[], bookings: obj.bookings as Booking[], todos: obj.todos as Todo[] }`, then, when `obj.pages !== undefined`, sets `data.pages = obj.pages as SavedPage[]`, and returns `data`. Import `isSavedPage` and `type SavedPage` from `'../shared/savedPages.ts'`.
- **parse-check**: `parseJson` throws `new TripError(BAD_BACKUP)` when the text is not JSON; when it is not an object with `version` equal to `1` and array `trips`, `bookings` and `todos`; or when any record is wrong. A trip needs string `id`, `name`, `start`, `end` and `updatedAt`. A booking needs string `id`, `tripId`, `title`, `date`, `time`, `place`, `ref`, `notes` and `updatedAt`, a `type` that is in `BOOKING_TYPES`, and boolean `booked`. A to-do needs string `id`, `tripId`, `title` and `updatedAt`, and boolean `done`. `deleted`, when present, must be boolean. `pages`, when present, must be an array whose every entry passes `isSavedPage(entry)`.
- **no-any**: never write `any` (lint fails on it). Read the parsed file as `unknown` and narrow it; cast checked values with the real types, for example `obj.trips as Trip[]`, `obj.bookings as Booking[]`, `obj.todos as Todo[]`, and check a booking type with exactly `BOOKING_TYPES.some((t) => t === b.type)`, never `BOOKING_TYPES.includes(...)` (which does not typecheck on a string).
- **round-trip**: `parseJson(exportJson(data))` equals `data`.
- **merge**: `mergeData(mine, theirs)` is `{ version: 1, trips: mergeRecords(mine.trips, theirs.trips), bookings: mergeRecords(...), todos: mergeRecords(...) }`, plus `pages: mergeRecords(mine.pages ?? [], theirs.pages ?? [])` when either side has `pages` (otherwise no `pages` key).
- **pages**: kept Gemini pages travel in the backup and merge across devices like trips ("Apps: the Ask an AI panel in every app, adding Planner and Trip planner").

## Out of scope
Reading files from disk, the import file from Claude (`importFile.ts`).
