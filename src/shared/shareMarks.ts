/** Where my changes stand with a person who decides on them: waiting, accepted or refused. */
import type { Rec } from './records.ts'
import { isChosen, sameRecord, type Records, type Shareable } from './shareParts.ts'
import type { PartFile } from './sharePartFile.ts'
import { sentRecords } from './shareSent.ts'
import { answerId, type Answer, type Terms } from './shareTerms.ts'

export type MarkState = 'waiting' | 'refused' | 'accepted'
/** Where one of my changes stands with the person who decides on it. */
export interface Mark { collection: string; id: string; state: MarkState; answer: Answer | null; record: Rec | null }

/** My changes the other person has yet to decide on, and their answers I have not seen. None when they do not decide. */
export function marksFrom<D>(app: Shareable<D>, data: D, part: PartFile, terms: Terms, last: Records | null): Mark[] {
  if (!part.decide) return []
  const mine = app.toRecords(data)
  const find = (collection: string, id: string) => mine[collection]?.find((r) => r.id === id) ?? null
  const answered = new Set(part.answers.map(answerId))
  const accepted = new Set(part.answers.filter((a) => a.ok).map((a) => a.collection + ' ' + a.id))
  const alone = [...(app.single ?? []), ...app.extras.map((e) => e.key)]
  const waits = (collection: string, r: Rec): boolean => {
    if (answered.has(answerId({ collection, id: r.id, at: r.updatedAt }))) return false
    const theirs = part.records[collection]?.find((t) => t.id === r.id)
    if (theirs !== undefined) return r.updatedAt > theirs.updatedAt && !sameRecord(app, collection, r, theirs)
    if (r.deleted === true) return false
    // Not in their file: new to them, or something they no longer share, which waits for nobody.
    const keys = app.keysOf(collection, r, data).filter((key) => isChosen(app, terms.choice, key))
    return keys.some((key) => part.keys.includes(key) || (!terms.got.includes(key) && !alone.includes(key) && !accepted.has(collection + ' ' + r.id)))
  }
  const waiting = Object.entries(sentRecords(app, data, terms, last, part.records)).flatMap(([collection, records]) =>
    records.filter((r) => waits(collection, r)).map((r): Mark => ({ collection, id: r.id, state: 'waiting', answer: null, record: find(collection, r.id) })))
  const seen = new Set(terms.seen)
  const answers = part.answers.filter((a) => !seen.has(answerId(a))).map((a): Mark => ({ collection: a.collection, id: a.id, state: a.ok ? 'accepted' : 'refused', answer: a, record: find(a.collection, a.id) }))
  return [...waiting, ...answers]
}
