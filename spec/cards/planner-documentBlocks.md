# planner documentBlocks.ts

**File:** `src/planner/documentBlocks.ts`
**Tests:** `tests/planner-documentBlocks.test.ts`
**Depends on:** `src/planner/workText.ts`

## Purpose
Reads a work document's text as headings, bullets, tables, code and paragraphs, each keeping its line number, so Planner lays it out and a comment still lands on one line ("Planner: build reviews open as a short, structured page").

## Interface
```ts
export interface BlockLine { line: number; text: string }
export interface BlockItem extends BlockLine { depth: number; number?: number }
export type Block =
  | { kind: 'heading'; line: number; level: number; text: string }
  | { kind: 'text'; line: number; text: string }
  | { kind: 'list'; ordered: boolean; items: BlockItem[] }
  | { kind: 'table'; head: string[]; rows: { line: number; cells: string[] }[] }
  | { kind: 'code'; lines: BlockLine[] }
export interface Inline { kind: 'plain' | 'bold' | 'code' | 'link'; text: string; href?: string }
export function documentBlocks(body: string): Block[]
export function inlineParts(text: string): Inline[]
```

## Rules
- **blocks**: lines are numbered from 1; `#` to `######` lines are headings, `-`, `*`, `+` and `1.` lines are list items (two spaces of indent are one depth, 3 at most), any other line with text is a paragraph, and blank lines are left out. Items next to each other of the same kind of list share one list.
- **table**: a line with `|` over a divider line such as `|---|:--|` is a table's header; each following line with `|` is a row. A `|` inside backticks or after a backslash stays in its cell. A `|` line with no divider is a paragraph.
- **code**: a fence of backticks and its lines are one code block; one never closed runs to the end.
- **cards**: a fence of four or more backticks straight after a heading that names a `.md` file, as a cards document gives each card, is laid out as if the fence were not there.
- **inline**: `**bold**`, backticked code, and `[text](https://…)` links to `http` or `https`; everything else, HTML and other links included, stays as written.

## Out of scope
Drawing the blocks, which `DocumentText.tsx` does.

## Exact code
Tested in a scratch copy; the runner applies it.

```
/** Reads a work document's text as headings, bullets, tables, code and paragraphs, each keeping its line number,
 * so Planner lays it out and a comment still lands on one line ("Planner: build reviews open as a short, structured page"). */
import { documentLines } from './workText.ts'

/** One line of the document, numbered from 1. */
export interface BlockLine { line: number; text: string }
export interface BlockItem extends BlockLine {
  /** How far the bullet is indented: 0 for the first level. */
  depth: number
  /** The number written before it, in a numbered list. */
  number?: number
}
export type Block =
  | { kind: 'heading'; line: number; level: number; text: string }
  | { kind: 'text'; line: number; text: string }
  | { kind: 'list'; ordered: boolean; items: BlockItem[] }
  | { kind: 'table'; head: string[]; rows: { line: number; cells: string[] }[] }
  | { kind: 'code'; lines: BlockLine[] }

/** A piece of a line: plain, bold, code, or a link to a web page. */
export interface Inline { kind: 'plain' | 'bold' | 'code' | 'link'; text: string; href?: string }

const HEADING = /^(#{1,6})\s+(.*?)\s*#*$/
const ITEM = /^(\s*)(?:[-*+]|(\d+)[.)])\s+(.*)$/
const FENCE = /^\s*(`{3,})/
const DIVIDER = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/

/** A table row's cells; a `|` inside backticks or after a backslash belongs to its cell. */
function cells(row: string): string[] {
  const out: string[] = ['']
  let code = false
  const text = row.trim().replace(/^\|/, '').replace(/(^|[^\\])\|$/, '$1')
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '\\' && text[i + 1] === '|') { out[out.length - 1] += '|'; i++; continue }
    if (text[i] === '`') code = !code
    if (text[i] === '|' && !code) out.push('')
    else out[out.length - 1] += text[i]
  }
  return out.map((c) => c.trim())
}

/** The document's blocks, in order; blank lines are left out. A file given between four backticks after a heading
 * that names a `.md` file, as a cards document gives each card, is laid out too; any other fence is code. */
export function documentBlocks(body: string): Block[] {
  const lines = documentLines(body)
  const blocks: Block[] = []
  let laidOut = ''   // the fence around a card that is laid out rather than shown as code
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i]
    if (raw.trim() === '') continue
    if (laidOut !== '' && raw.trim() === laidOut) { laidOut = ''; continue }
    const fence = FENCE.exec(raw)?.[1]
    const last = blocks.at(-1)
    if (fence !== undefined) {
      if (fence.length > 3 && last?.kind === 'heading' && /\.md`?$/.test(last.text)) { laidOut = fence; continue }
      const code: BlockLine[] = []
      for (i++; i < lines.length && lines[i].trim() !== fence; i++) code.push({ line: i + 1, text: lines[i] })
      blocks.push({ kind: 'code', lines: code })
      continue
    }
    const heading = HEADING.exec(raw)
    if (heading !== null) { blocks.push({ kind: 'heading', line: i + 1, level: heading[1].length, text: heading[2] }); continue }
    if (raw.includes('|') && DIVIDER.test(lines[i + 1] ?? '') && (lines[i + 1] ?? '').includes('|')) {
      const rows: { line: number; cells: string[] }[] = []
      const head = cells(raw)
      for (i += 2; i < lines.length && lines[i].includes('|'); i++) rows.push({ line: i + 1, cells: cells(lines[i]) })
      i--
      blocks.push({ kind: 'table', head, rows })
      continue
    }
    const item = ITEM.exec(raw)
    if (item !== null) {
      const ordered = item[2] !== undefined
      const found: BlockItem = { line: i + 1, text: item[3], depth: Math.min(3, Math.floor(item[1].replace(/\t/g, '  ').length / 2)), ...(ordered ? { number: Number(item[2]) } : {}) }
      if (last?.kind === 'list' && last.ordered === ordered) last.items.push(found)
      else blocks.push({ kind: 'list', ordered, items: [found] })
      continue
    }
    blocks.push({ kind: 'text', line: i + 1, text: raw.trim() })
  }
  return blocks
}

/** A line's pieces: `**bold**`, `` `code` `` and `[links](https://…)`; anything else stays as written. */
export function inlineParts(text: string): Inline[] {
  const out: Inline[] = []
  let at = 0
  for (const m of text.matchAll(/`([^`]+)`|\*\*(.+?)\*\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g)) {
    if (m.index > at) out.push({ kind: 'plain', text: text.slice(at, m.index) })
    if (m[1] !== undefined) out.push({ kind: 'code', text: m[1] })
    else if (m[2] !== undefined) out.push({ kind: 'bold', text: m[2].replace(/`/g, '') })
    else out.push({ kind: 'link', text: m[3], href: m[4] })
    at = m.index + m[0].length
  }
  if (at < text.length) out.push({ kind: 'plain', text: text.slice(at) })
  return out
}
```
