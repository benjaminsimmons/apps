/** Reads a brief document: whether a body is a brief, its cases under Done when, and the display name for any document
 * ("a brief waiting for approval is called a brief"). Reads them as `spec/work_brief.py` does. */
import type { WorkDocument } from './workTypes.ts'
import { DOCUMENT_NAMES } from './workText.ts'

/** A line heading a file the document gives, as `FILE_LINE` in `spec/work_cards.py`. */
const FILE_LINE = /^#{2,4} File: \S+\s*$/
/** A case: a `- ` or `* ` bullet with text after it, after any leading spaces. */
const BULLET = /^\s*[-*] (.+)$/

/** True when the body, with any leading blank space removed, starts with `# Brief`. */
export function isBrief(body: string): boolean {
  return body.trimStart().startsWith('# Brief')
}

/** The brief's cases: each bullet under the line `## Done when`, up to the next `## ` heading, counting only the text
 * before the first file the brief gives. */
export function briefCases(body: string): string[] {
  const lines = body.split(/\r?\n/)
  const cut = lines.findIndex((l) => FILE_LINE.test(l.trim()))
  const text = cut < 0 ? lines : lines.slice(0, cut)
  const start = text.findIndex((l) => l.trimEnd() === '## Done when')
  if (start < 0) return []
  const rest = text.slice(start + 1)
  const end = rest.findIndex((l) => l.startsWith('## '))
  return (end < 0 ? rest : rest.slice(0, end)).flatMap((l) => {
    const found = BULLET.exec(l)
    return found === null ? [] : [found[1]]
  })
}

/** `Brief` for a cards document that is a brief, otherwise the usual name from `DOCUMENT_NAMES`. */
export function documentName(doc: WorkDocument): string {
  if (doc.moved !== undefined) return doc.moved.name
  if (doc.type === 'cards' && isBrief(doc.body)) return 'Brief'
  return DOCUMENT_NAMES[doc.type]
}
