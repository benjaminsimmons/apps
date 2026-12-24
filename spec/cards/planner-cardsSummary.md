# planner cardsSummary.ts

**File:** `src/planner/cardsSummary.ts`
**Tests:** `tests/planner-cardsSummary.test.ts`
**Depends on:** `src/planner/workText.ts`

## Purpose
Works out the short summary of a cards document in plain words: whether the saved data changes and whether older files still open, then one line per card on what it does ("Planner: the cards approval page leads with a short summary, with the full cards folded away").

## Interface
```ts
/** One file a cards document gives: its path and its whole text. */
export interface DocumentFile { path: string; text: string }
/** One card, as the summary shows it. */
export interface CardLine {
  /** The card's file name without `.md`, such as `planner-types`. */
  name: string
  /** The file the card builds, from its File line, or '' when it names none. */
  file: string
  /** The first sentence of its Purpose. */
  purpose: string
  /** How many rules it has. */
  rules: number
}
export interface CardsSummary {
  cards: CardLine[]
  /** The paths of the test files the document gives, in order. */
  testFiles: string[]
  /** The names of the cards that change the saved data: those whose file is a types file. */
  savedData: string[]
  /** True when one of those cards says older files still open. */
  olderFilesOpen: boolean
  /** How many lines the whole document has. */
  lines: number
}
export function documentFiles(body: string): DocumentFile[]
export function cardLine(name: string, text: string): CardLine
export function cardsSummary(body: string): CardsSummary
export function savedDataText(summary: CardsSummary): string
export function cardText(card: CardLine): string
export function sizeText(summary: CardsSummary): string
```

## Rules
- **files**: `documentFiles` reads the document as the runner does (`spec/work_cards.py`). It splits the body into lines with `documentLines`. A heading is a line that, trimmed, matches `/^#{2,4} File: (\S+)\s*$/`. When the next line that is not blank is exactly four backticks (trimmed), the file's text is every line after that fence, up to the next line that is exactly four backticks, joined with `\n`. With no closing fence the text runs to the end. A heading not followed by a fence is skipped. Example: `'#### File: spec/cards/a.md\nno fence here\n  ## File: tests/a.test.ts  \n\n````\nx\ny'` gives `[{ path: 'tests/a.test.ts', text: 'x\ny' }]`.
- **card-line**: `cardLine(name, text)` gives:
  - `file`: from the first line starting `**File:**` or `File:`, the text between its backticks (or the first word after the colon when there are none); `''` when there is no such line.
  - `purpose`: the lines that are not blank, between a line that is `## Purpose` when trimmed and the next line starting `## `, joined with single spaces. Every task-title reference in brackets is removed (`/\s*\("[^"]*"\)/g`). Then it keeps the text up to and including the first `.` that is followed by a space or the end, adding a `.` when there is none. `No purpose given.` when it is blank. Example: `The saved data's shapes ("Planner: a made-up task"). Kept short.` gives `The saved data's shapes.`
  - `rules`: the number of lines starting `- **` between `## Rules` and the next line starting `## `.
- **summary**: `cardsSummary(body)` takes `documentFiles(body)`:
  - each path starting `spec/cards/` is a card, named after its file name without `.md`, read with `cardLine`;
  - each path starting `tests/` or `e2e/` goes into `testFiles`;
  - any other path is left out;
  - `lines` is `documentLines(body).length`.
- **saved-data**: a card is in `savedData` when its `file` matches `/(^|\/)\w*types\.ts$/i` (`src/planner/types.ts` and `src/planner/workTypes.ts` do; `src/planner/Thing.tsx` does not). `olderFilesOpen` is true when the text of any card in `savedData` contains `older files` in any case. The same words in another card do not count.
- **wording**: each output reads exactly as follows.
  - `savedDataText`: with no saved-data card it reads `The saved data does not change: no card changes a types file.` Otherwise it reads `The saved data changes, in ` with the names joined by `, `, then `. The cards say older files still open.` when `olderFilesOpen` is true, or `. No card says older files still open: check before approving.` when it is not.
  - `cardText`: for example `planner-Thing: Shows the thing. (src/planner/Thing.tsx, 2 rules)`. It says `1 rule` for one, and `no file named` in place of the file when `file` is `''`.
  - `sizeText`: for example `2 cards and 1 test file; the full text is 2,512 lines.` Counts of one are singular, and the line count is written with `toLocaleString('en-US')`.

## Out of scope
Showing the summary (`CardsSummaryBox.tsx` does), Gemini, and reading the work order's `touchesSavedData` flag.

## Exact code
Tested in a scratch copy; the runner applies it.

`````
/** Works out the short summary of a cards document in plain words: whether the saved data changes and whether older
 * files still open, then one line per card on what it does
 * ("Planner: the cards approval page leads with a short summary, with the full cards folded away"). */
import { documentLines } from './workText.ts'

/** One file a cards document gives: its path and its whole text. */
export interface DocumentFile { path: string; text: string }
/** One card, as the summary shows it. */
export interface CardLine {
  /** The card's file name without `.md`, such as `planner-types`. */
  name: string
  /** The file the card builds, from its File line, or '' when it names none. */
  file: string
  /** The first sentence of its Purpose. */
  purpose: string
  /** How many rules it has. */
  rules: number
}
export interface CardsSummary {
  cards: CardLine[]
  /** The paths of the test files the document gives, in order. */
  testFiles: string[]
  /** The names of the cards that change the saved data: those whose file is a types file. */
  savedData: string[]
  /** True when one of those cards says older files still open. */
  olderFilesOpen: boolean
  /** How many lines the whole document has. */
  lines: number
}

const HEADING = /^#{2,4} File: (\S+)\s*$/
const FENCE = '````'
const TYPES_FILE = /(^|\/)\w*types\.ts$/i

/** The files the document gives, read as the runner reads them (`spec/work_cards.py`). */
export function documentFiles(body: string): DocumentFile[] {
  const lines = documentLines(body)
  const files: DocumentFile[] = []
  let i = 0
  while (i < lines.length) {
    const m = HEADING.exec(lines[i].trim())
    i++
    if (m === null) continue
    let j = i
    while (j < lines.length && lines[j].trim() === '') j++
    if (j >= lines.length || lines[j].trim() !== FENCE) continue
    const start = j + 1
    let end = start
    while (end < lines.length && lines[end].trim() !== FENCE) end++
    files.push({ path: m[1], text: lines.slice(start, end).join('\n') })
    i = end + 1
  }
  return files
}

/** The lines between a `## ` heading and the next one, or none when the heading is missing. */
function section(lines: string[], heading: string): string[] {
  const at = lines.findIndex((l) => l.trim() === heading)
  if (at < 0) return []
  const out: string[] = []
  for (const l of lines.slice(at + 1)) {
    if (l.startsWith('## ')) break
    out.push(l)
  }
  return out
}

/** The first sentence, ending with a `.` followed by a space or the end. */
function firstSentence(text: string): string {
  const m = /\.(\s|$)/.exec(text)
  return m === null ? text + '.' : text.slice(0, m.index + 1)
}

/** One card's file, the first sentence of its purpose, and how many rules it has. */
export function cardLine(name: string, text: string): CardLine {
  const lines = documentLines(text)
  const fileLine = lines.find((l) => l.startsWith('**File:**') || l.startsWith('File:'))
  let file = ''
  if (fileLine !== undefined) {
    const ticked = /`([^`]*)`/.exec(fileLine)
    file = ticked !== null ? ticked[1] : (fileLine.slice(fileLine.indexOf(':') + 1).replace(/^\*\*/, '').trim().split(/\s+/)[0] ?? '')
  }
  const joined = section(lines, '## Purpose').map((l) => l.trim()).filter((l) => l !== '').join(' ').replace(/\s*\("[^"]*"\)/g, '').trim()
  const purpose = joined === '' ? 'No purpose given.' : firstSentence(joined)
  const rules = section(lines, '## Rules').filter((l) => l.startsWith('- **')).length
  return { name, file, purpose, rules }
}

/** The summary of a whole cards document. */
export function cardsSummary(body: string): CardsSummary {
  const cards: CardLine[] = []
  const testFiles: string[] = []
  const texts: string[] = []
  for (const f of documentFiles(body)) {
    if (f.path.startsWith('spec/cards/')) {
      const base = f.path.slice(f.path.lastIndexOf('/') + 1).replace(/\.md$/, '')
      cards.push(cardLine(base, f.text))
      texts.push(f.text)
    } else if (f.path.startsWith('tests/') || f.path.startsWith('e2e/')) {
      testFiles.push(f.path)
    }
  }
  const saving = cards.map((c, i) => ({ c, text: texts[i] })).filter(({ c }) => TYPES_FILE.test(c.file))
  return {
    cards,
    testFiles,
    savedData: saving.map(({ c }) => c.name),
    olderFilesOpen: saving.some(({ text }) => text.toLowerCase().includes('older files')),
    lines: documentLines(body).length,
  }
}

/** Whether the saved data changes, and whether older files still open. */
export function savedDataText(summary: CardsSummary): string {
  if (summary.savedData.length === 0) return 'The saved data does not change: no card changes a types file.'
  return 'The saved data changes, in ' + summary.savedData.join(', ')
    + (summary.olderFilesOpen ? '. The cards say older files still open.' : '. No card says older files still open: check before approving.')
}

const count = (n: number, one: string, many: string): string => n + ' ' + (n === 1 ? one : many)

/** One card's line: its name, what it does, its file and how many rules it has. */
export function cardText(card: CardLine): string {
  return card.name + ': ' + card.purpose + ' (' + (card.file === '' ? 'no file named' : card.file) + ', ' + count(card.rules, 'rule', 'rules') + ')'
}

/** How many cards and test files, and how long the whole text is. */
export function sizeText(summary: CardsSummary): string {
  return count(summary.cards.length, 'card', 'cards') + ' and ' + count(summary.testFiles.length, 'test file', 'test files')
    + '; the full text is ' + summary.lines.toLocaleString('en-US') + (summary.lines === 1 ? ' line.' : ' lines.')
}
`````
