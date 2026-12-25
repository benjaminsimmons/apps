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
