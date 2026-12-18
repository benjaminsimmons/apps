/** One record Gemini's file changes or adds. */
export interface AnswerChange {
  /** The list and the record's id, such as `bookings:b1`. */
  key: string
  /** Such as `Bookings: Flight to Hobart`. */
  label: string
  isNew: boolean
}

type Rec = Record<string, unknown>

const LIST_NAMES: Record<string, string> = { todos: 'To-dos' }

function isRecord(value: unknown): value is Rec {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readObject(text: string): Rec | null {
  try {
    const value: unknown = JSON.parse(text)
    return isRecord(value) ? value : null
  } catch {
    return null
  }
}

function records(value: unknown): Rec[] {
  return Array.isArray(value) ? value.filter(isRecord) : []
}

/** The record without its updatedAt, with its keys in order, as text. */
function content(record: Rec): string {
  return JSON.stringify(Object.keys(record).filter((key) => key !== 'updatedAt').sort().map((key) => [key, record[key]]))
}

function listName(list: string): string {
  return LIST_NAMES[list] ?? list.charAt(0).toUpperCase() + list.slice(1)
}

function recordName(record: Rec): string {
  for (const field of ['name', 'title', 'date']) {
    const value = record[field]
    if (typeof value === 'string' && value !== '') return value
  }
  return String(record.id)
}

export function answerChanges(current: unknown, answerText: string): AnswerChange[] {
  const answer = readObject(answerText)
  if (answer === null) return []
  const now = isRecord(current) ? current : {}
  const changes: AnswerChange[] = []
  for (const list of Object.keys(answer)) {
    if (list === 'pages' || !Array.isArray(answer[list])) continue
    const before = new Map(records(now[list]).map((record) => [String(record.id), record]))
    for (const record of records(answer[list])) {
      if (typeof record.id !== 'string') continue
      const old = before.get(record.id)
      if (old !== undefined && content(old) === content(record)) continue
      changes.push({ key: list + ':' + record.id, label: listName(list) + ': ' + recordName(record), isNew: old === undefined })
    }
  }
  return changes
}

export function pickAnswer(answerText: string, keys: string[]): string {
  const answer = readObject(answerText)
  if (answer === null) return answerText
  const picked = new Set(keys)
  const out: Rec = {}
  for (const [list, value] of Object.entries(answer)) {
    out[list] = Array.isArray(value) && list !== 'pages'
      ? value.filter((record) => isRecord(record) && picked.has(list + ':' + String(record.id)))
      : value
  }
  return JSON.stringify(out)
}
