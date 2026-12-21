# planner paste.ts

**File:** `src/planner/paste.ts`
**Tests:** `tests/planner-paste.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/lists.ts`, `src/planner/tasks.ts`, `src/planner/dates.ts`, `src/shared/csv.ts`, `src/shared/records.ts`, `src/planner/steps.ts`

## Purpose
The "Paste to import" box: a person (or an AI assistant using the app's screens) pastes tasks as plain lines or as
spreadsheet rows, sees a preview, and imports them. This is how email, Microsoft To Do or any other source gets in.

## Interface
```ts
import type { DateString, PlannerData } from './types.ts'

/** One step of a pasted task. */
export interface PasteStep {
  title: string
  done: boolean
}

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
- **lines-mode**: when the first non-blank line, read as CSV, has no cell equal to `title` ignoring case and spaces, every non-blank line is one task in `defaultList`. Leading spaces and a leading `- `, `* ` or `• ` are removed; then a leading `[ ] ` means not done and `[x] ` or `[X] ` means done, and is removed too. Example: `'- [x] Pay rent'` gives title `'Pay rent'`, done true. Other fields: `due: null`, `notes: ''`, `important: false`, `steps: []`.
- **csv-mode**: otherwise the text is read with `parseCsv`, the first row is the header, and columns are found by header name, ignoring case and spaces: `Title`, `List`, `Due`, `Notes`, `Important`, `Done`. Missing columns give the defaults above, and an empty `List` gives `defaultList`. Rows with a blank title are skipped with no problem.
- **steps-column** ("Planner: a Steps column in the paste import"): a `Steps` column holds the task's steps in the form the spreadsheet download writes: split on `;` or a line break, each part trimmed; a leading `[x]` or `[X]` means done and `[ ]` not done, and is removed; blank parts are skipped. `'[x] Passport; [ ] Charger;; Snacks '` gives Passport (done), Charger and Snacks. A step longer than 200 characters is cut, with the problem `'Row ' + n + ': a step was cut to 200 characters.'` (once per row); only the first `MAX_STEPS` (from `steps.ts`) are kept, with the problem `'Row ' + n + ': only the first 50 steps were kept.'`.
- **tab-rows**: rows copied from Excel or Google Sheets come as tab-separated text. When the first non-blank line contains a tab, every non-blank line is split on tabs instead of read as CSV; the same header check and row rules then apply. Blank lines before the header are ignored in both cases, exactly as in the Shape.
- **yes-values**: `Important` and `Done` are true for `yes`, `y`, `true`, `1` or `x`, ignoring case and spaces, and false otherwise.
- **bad-date**: a non-empty `Due` that `readDate` cannot read gives `due: null` and the problem `'Row ' + n + ': "' + value + '" is not a date, so the task has no due date.'`, where `n` counts the rows after the header from 1.
- **long-title**: a title longer than 200 characters is cut to its first 200 characters with the problem `'Row ' + n + ': the title was cut to 200 characters.'` (in lines mode `n` counts the non-blank lines from 1).
- **apply**: `applyPaste` adds each row in order. Its list is the live list whose name matches `row.list` ignoring case; when there is none, a new list named `row.list` is added first with `addList(data, row.list, newId(), now)`. The task is added with `addTask(data, listId, row.title, newId(), now, { due: row.due, notes: row.notes, important: row.important })`; then each step is added in order with `addStep(data, taskId, step.title, newId(), now)` and ticked with `toggleStep` when done; when `row.done` is true it is then marked done with `done: true` and `completedAt: now.toISOString()`.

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

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { DateString, PlannerData } from './types.ts'
import { parseCsv } from '../shared/csv.ts'
import { addList } from './lists.ts'
import { addTask, completeTask } from './tasks.ts'
import { isValidDate } from './dates.ts'
import { addStep, MAX_STEPS, toggleStep } from './steps.ts'

const YES = ['yes', 'y', 'true', '1', 'x']

function isYes(value: string): boolean {
  return YES.includes(value.trim().toLowerCase())
}

function cut(title: string, n: number, problems: string[]): string {
  if (title.length > 200) {
    problems.push(`Row ${n}: the title was cut to 200 characters.`)
    return title.substring(0, 200)
  }
  return title
}

/** A Steps cell, as the spreadsheet download writes it: steps separated by `;`, each started with `[x]` when done or `[ ]` when not. */
function readSteps(value: string, n: number, problems: string[]): PasteStep[] {
  const steps: PasteStep[] = []
  let long = false
  for (const part of value.split(/[;\n]/)) {
    let title = part.trim()
    let done = false
    if (/^\[[xX]\]/.test(title)) { done = true; title = title.substring(3).trim() }
    else if (title.startsWith('[ ]')) title = title.substring(3).trim()
    if (title === '') continue
    if (title.length > 200) { long = true; title = title.substring(0, 200) }
    steps.push({ title, done })
  }
  if (steps.length > MAX_STEPS) problems.push(`Row ${n}: only the first ${MAX_STEPS} steps were kept.`)
  if (long) problems.push(`Row ${n}: a step was cut to 200 characters.`)
  return steps.slice(0, MAX_STEPS)
}

export function readDate(value: string): DateString | null {
  const trimmed = value.trim()
  if (trimmed === '') return null
  
  // Try YYYY-MM-DD format first
  if (isValidDate(trimmed)) return trimmed
  
  // Try D/M/YYYY or DD/MM/YYYY format (day first, as in Australia)
  const match = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (match) {
    const day = parseInt(match[1], 10)
    const month = parseInt(match[2], 10)
    const year = parseInt(match[3], 10)
    
    // Create a date string in YYYY-MM-DD format
    const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    
    if (isValidDate(dateStr)) return dateStr
  }
  
  return null
}

function parseLines(lines: string[], defaultList: string): PastePreview {
  const rows: PasteRow[] = []
  const problems: string[] = []
  
  for (let i = 0; i < lines.length; i++) {
    let line = lines[i].trim()
    if (line === '') continue
    
    // Remove leading spaces and list markers
    line = line.replace(/^[ \t]*[-*•] */g, '')
    
    // Check for done marker
    let done = false
    if (line.startsWith('[ ]')) {
      line = line.substring(3).trim()
    } else if (line.startsWith('[x]') || line.startsWith('[X]')) {
      line = line.substring(3).trim()
      done = true
    }
    
    const title = cut(line, i + 1, problems)
    
    rows.push({
      title,
      list: defaultList,
      due: null,
      notes: '',
      important: false,
      done,
      steps: [],
    })
  }
  
  return { rows, problems }
}

function parseRows(rows: string[][], defaultList: string): PastePreview {
  const problems: string[] = []
  const resultRows: PasteRow[] = []
  
  // Skip empty header rows
  let headerIndex = 0
  while (headerIndex < rows.length && rows[headerIndex].length === 0) {
    headerIndex++
  }
  
  if (headerIndex >= rows.length) return { rows: [], problems: [] }
  
  const header = rows[headerIndex].map((c) => c.trim().toLowerCase())
  
  // Process data rows
  for (let i = headerIndex + 1; i < rows.length; i++) {
    const row = rows[i]
    
    // Skip empty rows
    if (row.length === 0 || (row.length === 1 && row[0] === '')) continue
    
    // Map columns by header names
    const titleCol = header.indexOf('title')
    const listCol = header.indexOf('list')
    const dueCol = header.indexOf('due')
    const notesCol = header.indexOf('notes')
    const importantCol = header.indexOf('important')
    const doneCol = header.indexOf('done')
    const stepsCol = header.indexOf('steps')
    
    // Get title
    let title = ''
    if (titleCol >= 0 && row[titleCol] !== undefined) {
      title = row[titleCol].trim()
    }
    
    // Skip rows with blank titles
    if (title === '') continue
    
    // Process other fields
    const list = (listCol >= 0 && row[listCol] !== undefined && row[listCol].trim() !== '')
      ? row[listCol].trim()
      : defaultList
    
    let due: DateString | null = null
    if (dueCol >= 0 && row[dueCol] !== undefined && row[dueCol].trim() !== '') {
      const dateValue = row[dueCol].trim()
      due = readDate(dateValue)
      if (due === null && dateValue !== '') {
        problems.push(`Row ${i - headerIndex}: "${dateValue}" is not a date, so the task has no due date.`)
      }
    }
    
    const notes = (notesCol >= 0 && row[notesCol] !== undefined) ? row[notesCol].trim() : ''
    const important = (importantCol >= 0 && row[importantCol] !== undefined) ? isYes(row[importantCol]) : false
    const done = (doneCol >= 0 && row[doneCol] !== undefined) ? isYes(row[doneCol]) : false
    
    title = cut(title, i - headerIndex, problems)
    const steps = (stepsCol >= 0 && row[stepsCol] !== undefined) ? readSteps(row[stepsCol], i - headerIndex, problems) : []
    
    resultRows.push({
      title,
      list,
      due,
      notes,
      important,
      done,
      steps,
    })
  }
  
  return { rows: resultRows, problems }
}

/** One step of a pasted task. */
export interface PasteStep {
  title: string
  done: boolean
}

export interface PasteRow {
  title: string
  list: string
  due: DateString | null
  notes: string
  important: boolean
  done: boolean
  /** From a Steps column; empty when there is none. */
  steps: PasteStep[]
}

export interface PastePreview {
  rows: PasteRow[]
  problems: string[]
}

export function parsePaste(text: string, defaultList: string): PastePreview {
  const lines = text.split(/\r?\n/).filter((l) => l.trim() !== '')
  if (lines.length === 0) return { rows: [], problems: [] }
  
  const table = lines[0].includes('\t') ? lines.map((l) => l.split('\t')) : parseCsv(lines.join('\n'))
  const header = (table[0] ?? []).map((c) => c.trim().toLowerCase())
  
  return header.includes('title') ? parseRows(table, defaultList) : parseLines(lines, defaultList)
}

export function applyPaste(data: PlannerData, rows: PasteRow[], newId: () => string, now: Date): PlannerData {
  let result = data
  
  for (const row of rows) {
    // Find or create list
    let listId = result.lists.find(l => !l.deleted && l.name.toLowerCase() === row.list.toLowerCase())?.id
    
    if (!listId) {
      result = addList(result, row.list, newId(), now)
      listId = result.lists[result.lists.length - 1].id
    }
    
    // Add task
    result = addTask(result, listId, row.title, newId(), now, { 
      due: row.due, 
      notes: row.notes, 
      important: row.important 
    })
    
    const taskId = result.tasks[result.tasks.length - 1].id
    for (const step of row.steps) {
      const stepId = newId()
      result = addStep(result, taskId, step.title, stepId, now)
      if (step.done) result = toggleStep(result, taskId, stepId, now)
    }
    
    // If done, mark it complete
    if (row.done) {
      result = completeTask(result, taskId, newId(), now)
    }
  }
  
  return result
}
```
