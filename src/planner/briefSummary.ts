/** Reads a brief document: whether a body is a brief, its cases under Done when, and the display name for any document
 * ("a brief waiting for approval is called a brief"). */
import type { WorkDocument } from './workTypes.ts'
import { DOCUMENT_NAMES } from './workText.ts'

/** True when the body, with any leading blank space removed, starts with `# Brief`. */
export function isBrief(body: string): boolean {
  return body.trimStart().startsWith('# Brief')
}

/** The brief's cases under Done when: each `- ` or `* ` bullet line, stripped of its marker, before a `### File:` heading
 * or the end of the Done-when section. */
export function briefCases(body: string): string[] {
  const lines = body.split(/\r?\n/)
  const doneWhen = lines.findIndex((l) => l.trim() === '## Done when')
  if (doneWhen < 0) return []
  const cases: string[] = []
  for (const line of lines.slice(doneWhen + 1)) {
    if (line.startsWith('## ')) break
    if (line.startsWith('### File:')) break
    const trimmed = line.trimStart()
    if (trimmed.startsWith('- ')) {
      cases.push(trimmed.slice(2))
    } else if (trimmed.startsWith('* ')) {
      cases.push(trimmed.slice(2))
    }
  }
  return cases
}

/** `Brief` for a cards document that is a brief, otherwise the usual name from `DOCUMENT_NAMES`. */
export function documentName(doc: WorkDocument): string {
  if (doc.type === 'cards' && isBrief(doc.body)) return 'Brief'
  return DOCUMENT_NAMES[doc.type]
}
