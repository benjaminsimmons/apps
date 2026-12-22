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
