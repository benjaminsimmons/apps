# exercise transfer.ts

**File:** `src/exercise/transfer.ts`
**Tests:** `tests/exercise-transfer.test.ts`
**Depends on:** `src/shared/records.ts`, `src/exercise/types.ts`, `src/shared/savedPages.ts`

## Purpose
The Exercise planner's backup file: writing every type, exercise, plan and logged set out as one JSON file,
reading it back with a full check, and merging two copies so nothing is lost.

## Interface
```ts
import type { ExerciseData } from './types.ts'

export const BAD_BACKUP = 'This file is not an Exercise planner backup.'

export function exportJson(data: ExerciseData): string
export function parseJson(text: string): ExerciseData
export function mergeData(mine: ExerciseData, theirs: ExerciseData): ExerciseData
```

## Rules
- **export**: `exportJson(data)` is `JSON.stringify(data, null, 2)`.
- **parse**: `parseJson` gives `{ version: 1, types, exercises, plans, logs }` from the file, keeping each record as it is, plus `pages` when the file has it (a file without it gives an object without that key); other keys are ignored. After the checks it builds `const data: ExerciseData = { version: 1, types: obj.types as ExerciseType[], exercises: obj.exercises as Exercise[], plans: obj.plans as Plan[], logs: obj.logs as LogEntry[] }`, then, when `obj.pages !== undefined`, sets `data.pages = obj.pages as SavedPage[]`, and returns `data` (never `parsed`), so a key like `note` is dropped. Import `isSavedPage` and `type SavedPage` from `'../shared/savedPages.ts'`.
- **parse-check**: `parseJson` throws `new ExerciseError(BAD_BACKUP)` when the text is not JSON; when it is not an object with `version` equal to `1` and arrays `types`, `exercises`, `plans` and `logs`; or when any record is wrong. Every record needs string `id` and `updatedAt`, and `deleted`, when present, must be boolean. A type needs string `name` and an array `measures` whose every entry is a measure. An exercise needs string `name`, `typeId` and `howTo`. A plan needs string `name`, boolean `active` and an array `items`, each an object with string `id` and `exerciseId`, a `day` that is a weekday, number `sets` and an amounts object `target`. A log needs string `date` and `exerciseId` and an array `sets` of amounts objects. `pages`, when present, must be an array whose every entry passes `isSavedPage(entry)`. An amounts object is an object (not null, not an array) whose every key is a measure and every value a number.
- **optional-fields**: these fields may be left out; when present they must have the right kind, or the file is refused with `BAD_BACKUP`: an exercise's `equipment`, `videoUrl` and `notes` are strings and `muscles` an array of strings; a plan's `goal` and `prompt` are strings and `start` a string; a log's `notes` is a string and `effort` a whole number from 1 to 10. They are kept as written, and exported as they are.
- **no-any**: never write `any` (lint fails on it). Read the parsed file as `unknown` and narrow it; cast checked values with the real types, for example `obj.plans as Plan[]`. Check a measure with exactly `MEASURES.some((m) => m === value)` and a weekday with `WEEKDAYS.some((d) => d === value)`, never `.includes(...)` (which does not typecheck on a string).
- **round-trip**: `parseJson(exportJson(data))` equals `data`.
- **merge**: `mergeData(mine, theirs)` is `{ version: 1, types: mergeRecords(mine.types, theirs.types), exercises: mergeRecords(mine.exercises, theirs.exercises), plans: mergeRecords(mine.plans, theirs.plans), logs: mergeRecords(mine.logs, theirs.logs) }`, plus `pages: mergeRecords(mine.pages ?? [], theirs.pages ?? [])` when either side has `pages` (otherwise no `pages` key).
- **pages**: kept Gemini pages travel in the backup and merge across devices like plans ("Apps: the Ask an AI panel opens Gemini's answer in a new page, as a file or a checked web page, not as text on the page").

## Out of scope
Reading files from disk.
