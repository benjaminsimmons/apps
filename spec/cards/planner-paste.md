# planner paste.ts

**File:** `src/planner/paste.ts`
**Tests:** `tests/planner-paste.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/lists.ts`, `src/planner/tasks.ts`, `src/planner/dates.ts`, `src/shared/csv.ts`, `src/shared/records.ts`

## Purpose
The "Paste to import" box: a person (or an AI assistant using the app's screens) pastes tasks as plain lines or as
spreadsheet rows, sees a preview, and imports them. This is how email, Microsoft To Do or any other source gets in.

## Interface
```ts
import type { DateString, PlannerData } from './types.ts'

export interface PasteRow {
  title: string
  list: string
  due: DateString | null
  notes: string
  important: boolean
  done: boolean
}
export interface PastePreview {
  rows: PasteRow[]
  problems: string[]
}

export function readDate(value: string): DateString | null
export function parsePaste(text: string, defaultList: string): PastePreview
export function applyPaste(data: PlannerData, rows: PasteRow[], newId: () => string, now: Date): PlannerData
```

## Rules
- **read-date**: `readDate` trims the value and accepts `YYYY-MM-DD`, or `D/M/YYYY` and `DD/MM/YYYY` (day first, as in Australia), returning `YYYY-MM-DD` when `isValidDate` passes, else null. `'4/3/2027'` gives `'2027-03-04'`; `''`, `'31/02/2027'` and `'March 4'` give null.
- **lines-mode**: when the first non-blank line, read as CSV, has no cell equal to `title` ignoring case and spaces, every non-blank line is one task in `defaultList`. Leading spaces and a leading `- `, `* ` or `• ` are removed; then a leading `[ ] ` means not done and `[x] ` or `[X] ` means done, and is removed too. Example: `'- [x] Pay rent'` gives title `'Pay rent'`, done true. Other fields: `due: null`, `notes: ''`, `important: false`.
- **csv-mode**: otherwise the text is read with `parseCsv`, the first row is the header, and columns are found by header name, ignoring case and spaces: `Title`, `List`, `Due`, `Notes`, `Important`, `Done`. Missing columns give the defaults above, and an empty `List` gives `defaultList`. Rows with a blank title are skipped with no problem.
- **tab-rows**: rows copied from Excel or Google Sheets come as tab-separated text. When the first non-blank line contains a tab, every non-blank line is split on tabs instead of read as CSV; the same header check and row rules then apply. Blank lines before the header are ignored in both cases, exactly as in the Shape.
- **yes-values**: `Important` and `Done` are true for `yes`, `y`, `true`, `1` or `x`, ignoring case and spaces, and false otherwise.
- **bad-date**: a non-empty `Due` that `readDate` cannot read gives `due: null` and the problem `'Row ' + n + ': "' + value + '" is not a date, so the task has no due date.'`, where `n` counts the rows after the header from 1.
- **long-title**: a title longer than 200 characters is cut to its first 200 characters with the problem `'Row ' + n + ': the title was cut to 200 characters.'` (in lines mode `n` counts the non-blank lines from 1).
- **apply**: `applyPaste` adds each row in order. Its list is the live list whose name matches `row.list` ignoring case; when there is none, a new list named `row.list` is added first with `addList(data, row.list, newId(), now)`. The task is added with `addTask(data, listId, row.title, newId(), now, { due: row.due, notes: row.notes, important: row.important })`; when `row.done` is true it is then marked done with `done: true` and `completedAt: now.toISOString()`.

## Shape
Keep the file under about 130 lines, with these functions, each written once:
```ts
const YES = ['yes', 'y', 'true', '1', 'x']
function isYes(value: string): boolean { return YES.includes(value.trim().toLowerCase()) }
function cut(title: string, n: number, problems: string[]): string  // cuts to 200 and adds the long-title problem
function parseLines(lines: string[], defaultList: string): PastePreview
function parseRows(rows: string[][], defaultList: string): PastePreview  // rows[0] is the header
export function parsePaste(text: string, defaultList: string): PastePreview {
  const lines = text.split(/\r?\n/).filter((l) => l.trim() !== '')
  if (lines.length === 0) return { rows: [], problems: [] }
  const table = lines[0].includes('\t') ? lines.map((l) => l.split('\t')) : parseCsv(lines.join('\n'))
  const header = (table[0] ?? []).map((c) => c.trim().toLowerCase())
  return header.includes('title') ? parseRows(table, defaultList) : parseLines(lines, defaultList)
}
```
In `applyPaste`, call `newId()` (with brackets) each time an id is needed: `addList(data, row.list, newId(), now)`, `addTask(data, listId, row.title, newId(), now, …)`.
When a new list is added, its id is the last entry of the new data's `lists`.

## Out of scope
Steps, reminders and repeats in pasted text; other date formats.
