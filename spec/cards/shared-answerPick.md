# shared answerPick.ts

**File:** `src/shared/answerPick.ts`
**Tests:** `tests/shared-answerPick.test.ts`
**Depends on:** none

## Purpose

Lists what a data file from Gemini would change, record by record, and keeps only the records the person ticked,
so the "Ask an AI" panel can let them pick which of Gemini's changes to apply
("Apps: Ask an AI shows each of Gemini's changes so you pick which to apply").
It works on any app's file: each top-level list of records with a string `id` (trips, bookings, meals, exercises and so on).
Applying a file merges it, and records it leaves out stay as they are, so a file holding only the ticked records applies only those.

## Interface

```ts
/** One record Gemini's file changes or adds. */
export interface AnswerChange {
  /** The list and the record's id, such as `bookings:b1`. */
  key: string
  /** Such as `Bookings: Flight to Hobart`. */
  label: string
  isNew: boolean
}
export function answerChanges(current: unknown, answerText: string): AnswerChange[]
export function pickAnswer(answerText: string, keys: string[]): string
```

## Rules

- **changes**: `answerChanges` reads `answerText` as JSON. For each top-level key of it, in order, whose value is an array (except `pages`), and each object in that array with a string `id`, in order: it finds the record with that `id` in the same list of `current`. A record not there is new; a record there is changed when the two differ in anything but `updatedAt` (key order does not matter); an unchanged record is left out.
- **label**: the label is the list's name, then `: `, then the record's name. The list's name is `To-dos` for `todos`, and otherwise the key with its first letter in capitals (`trips` `Trips`). The record's name is its `name`, else its `title`, else its `date`, whichever is first a non-empty string, else its `id`.
- **bad-input**: when `answerText` is not JSON or not an object, `answerChanges` gives `[]`. When `current` is not an object, or a list is missing from it, every record of that list is new.
- **pick**: `pickAnswer` gives the same file as JSON text with, in each top-level array except `pages`, only the objects whose `list:id` key is in `keys`. Every other value is kept as it is. When `answerText` is not a JSON object it is given back unchanged.
- **no-unused**: no unused variables, and no `_`-named ones.

## Shape

The whole file, exactly:

```ts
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
```

## Out of scope

The tick boxes (the panel), applying the file and Undo (each app's actions).
