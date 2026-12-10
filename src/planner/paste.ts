import type { DateString, PlannerData } from './types.ts'
import { parseCsv } from '../shared/csv.ts'
import { addList } from './lists.ts'
import { addTask, completeTask } from './tasks.ts'
import { isValidDate } from './dates.ts'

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

export function readDate(value: string): DateString | null {
  const trimmed = value.trim()
  if (trimmed === '') return null
  
  // Try YYYY-MM-DD format first
  if (isValidDate(trimmed)) return trimmed
  
  // Try D/M/YYYY or DD/MM/YYYY format (day first)
  const match = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (match) {
    const [, day, month, year] = match
    const d = parseInt(day, 10)
    const m = parseInt(month, 10)
    const y = parseInt(year, 10)
    
    // Validate the date
    const dateStr = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    if (isValidDate(dateStr)) return dateStr
  }
  
  return null
}

function parseLines(lines: string[], defaultList: string): PastePreview {
  const rows: PasteRow[] = []
  const problems: string[] = []
  
  for (let i = 0; i < lines.length; i++) {
    let line = lines[i].trim()
    
    // Remove leading spaces and list markers
    if (line.startsWith('- ') || line.startsWith('* ') || line.startsWith('• ')) {
      line = line.substring(2)
    }
    
    // Check for done marker
    let done = false
    if (line.startsWith('[ ] ')) {
      line = line.substring(4)
    } else if (line.startsWith('[x] ') || line.startsWith('[X] ')) {
      line = line.substring(4)
      done = true
    }
    
    // Skip empty lines
    if (line === '') continue
    
    const title = cut(line, i + 1, problems)
    
    rows.push({
      title,
      list: defaultList,
      due: null,
      notes: '',
      important: false,
      done
    })
  }
  
  return { rows, problems }
}

function parseRows(rows: string[][], defaultList: string): PastePreview {
  const problems: string[] = []
  const result: PasteRow[] = []
  
  if (rows.length < 2) return { rows: [], problems }
  
  const header = rows[0]
  const titleIndex = header.findIndex(h => h.trim().toLowerCase() === 'title')
  const listIndex = header.findIndex(h => h.trim().toLowerCase() === 'list')
  const dueIndex = header.findIndex(h => h.trim().toLowerCase() === 'due')
  const notesIndex = header.findIndex(h => h.trim().toLowerCase() === 'notes')
  const importantIndex = header.findIndex(h => h.trim().toLowerCase() === 'important')
  const doneIndex = header.findIndex(h => h.trim().toLowerCase() === 'done')
  
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i]
    
    // Skip rows with blank title
    if (titleIndex >= 0 && (!row[titleIndex] || row[titleIndex].trim() === '')) continue
    
    let title = titleIndex >= 0 ? row[titleIndex] : ''
    if (title) {
      title = cut(title, i + 1, problems)
    }
    
    const list = (listIndex >= 0 && row[listIndex]) ? row[listIndex].trim() : defaultList
    const due = dueIndex >= 0 ? readDate(row[dueIndex] || '') : null
    
    if (dueIndex >= 0 && row[dueIndex] && !due) {
      problems.push(`Row ${i}: "${row[dueIndex]}" is not a date, so the task has no due date.`)
    }
    
    const notes = notesIndex >= 0 ? row[notesIndex] || '' : ''
    const important = importantIndex >= 0 ? isYes(row[importantIndex] || '') : false
    const done = doneIndex >= 0 ? isYes(row[doneIndex] || '') : false
    
    result.push({
      title,
      list,
      due,
      notes,
      important,
      done
    })
  }
  
  return { rows: result, problems }
}

export function parsePaste(text: string, defaultList: string): PastePreview {
  const lines = text.split(/\r?\n/).filter((l) => l.trim() !== '')
  if (lines.length === 0) return { rows: [], problems: [] }
  
  const header = (parseCsv(lines[0])[0] ?? []).map((c) => c.trim().toLowerCase())
  return header.includes('title') ? parseRows(parseCsv(text), defaultList) : parseLines(lines, defaultList)
}

export function applyPaste(data: PlannerData, rows: PasteRow[], newId: () => string, now: Date): PlannerData {
  let result = data
  
  for (const row of rows) {
    // Find or create the list
    let listId = result.lists.find(l => !l.deleted && l.name.toLowerCase() === row.list.toLowerCase())?.id
    
    if (!listId) {
      result = addList(result, row.list, newId(), now)
      listId = result.lists[result.lists.length - 1].id
    }
    
    // Add the task
    result = addTask(result, listId, row.title, newId(), now, { 
      due: row.due, 
      notes: row.notes, 
      important: row.important 
    })
    
    // If done, mark it complete
    if (row.done) {
      const taskId = result.tasks[result.tasks.length - 1].id
      result = completeTask(result, taskId, newId(), now)
    }
  }
  
  return result
}
