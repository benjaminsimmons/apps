# planner transfer.ts

**File:** `src/planner/transfer.ts`
**Tests:** `tests/planner-transfer.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/lists.ts`, `src/shared/records.ts`, `src/shared/csv.ts`

## Purpose
Backups and spreadsheets: the whole Planner as a JSON file (to restore, or to merge with a copy from another device),
and the tasks as a CSV file that opens in Excel or Google Sheets.

## Interface
```ts
import type { PlannerData } from './types.ts'

export const CSV_HEADER: string[]

export function exportJson(data: PlannerData): string
export function parseJson(text: string): PlannerData
export function mergeData(mine: PlannerData, theirs: PlannerData): PlannerData
export function exportCsv(data: PlannerData): string
```

## Rules
- **export-json**: `exportJson(data)` is `JSON.stringify(data, null, 2)`.
- **parse-json**: `parseJson` returns the parsed data when it is an object with `version` equal to 1 and `lists`, `tasks`, `areas` and `plans` all arrays, and `settings` an object. When `settings.extras` is not a boolean it becomes `false`.
- **parse-json-bad**: text that is not JSON, or JSON of another shape, throws `PlannerError('This file is not a Planner backup.')` (from `lists.ts`).
- **merge**: `mergeData` merges `lists`, `tasks`, `areas` and `plans` each with `mergeRecords(mine.x, theirs.x)`, keeps `mine.settings`, and has `version: 1`.
- **csv-header**: `CSV_HEADER` is `['Title', 'List', 'Done', 'Due', 'Important', 'My Day', 'Repeat', 'Notes', 'Steps', 'Priority', 'Focus plan', 'Created', 'Completed']`.
- **csv-rows**: `exportCsv` is `toCsv(CSV_HEADER, rows)` with one row per live task (not `deleted: true`) whose list is live, in order: the title; the list's name; `'yes'` or `'no'`; the due date or `''`; `'yes'` or `'no'`; the My Day date or `''`; the repeat, or `''` for `'none'`; the notes; the steps, each written `[x] ` (done) or `[ ] ` (not done) before its title, joined with `'; '`; the priority; the Focus plan's name or `''`; `createdAt`; `completedAt` or `''`.

## Out of scope
Reading CSV (the paste-in import does that), other file types.
