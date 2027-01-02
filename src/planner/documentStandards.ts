/** The standard each kind of document meets before it is offered to the person: a word limit and set headings ("Planner:
 * document standards checked before a document is offered"). The build queue checks the same rules
 * (spec/document_standards.py); a test compares them. */
import type { DocumentType } from './workTypes.ts'
import { PlannerError } from './lists.ts'

interface Standard { name: string; words: number; title?: string; headings: string[] }

export const STANDARDS: Record<DocumentType, Standard> = {
  cards: { name: 'brief', words: 1000, title: '# Brief', headings: ['Done when'] },
  walkthrough: { name: 'walkthrough', words: 300, headings: ['What to open', 'What to do', 'What you should see'] },
  'build review': { name: 'build review', words: 700, headings: ['Summary', 'Recommendation', 'Check before you answer', 'What was built', 'Details'] },
  plan: { name: 'plan', words: 1200, headings: ['What will be done'] },
  result: { name: 'result', words: 600, headings: ['Done', 'Verified', 'Not done', 'Needs your call'] },
}

/** What keeps the document from being offered, or '' when nothing does. */
export function wrongWithDocument(type: DocumentType, body: string): string {
  const rule = STANDARDS[type]
  // The tests a brief gives come after it and are not part of its page.
  const text = type === 'cards' ? body.replace(/^### File: [\s\S]*/m, '') : body
  const words = text.split(/\s+/).filter((w) => w !== '').length
  const found = [...text.matchAll(/^#{1,6}\s+(.*?):?\s*$/gm)].map((m) => m[1].trim().toLowerCase())
  const missing = rule.headings.filter((h) => !found.includes(h.toLowerCase()))
  return [
    ...(rule.title !== undefined && !text.trimStart().startsWith(rule.title) ? ['it does not start with "' + rule.title + '"'] : []),
    ...(missing.length > 0 ? ['it has no heading ' + missing.map((h) => '"' + h + '"').join(', ')] : []),
    ...(words > rule.words ? ['it has ' + String(words) + ' words, and at most ' + String(rule.words) + ' are allowed'] : []),
  ].join('; ')
}

/** Throws when a document breaks its standard, so it is never offered. */
export function checkDocument(type: DocumentType, body: string): void {
  const why = wrongWithDocument(type, body)
  if (why !== '') throw new PlannerError('This ' + STANDARDS[type].name + ' cannot be handed in yet: ' + why + '.')
}
