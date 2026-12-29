/** Sorting what came from one other person: what is taken straight away, what waits for this person to decide, and what
 * the other person has yet to decide ("Apps: a main person who accepts or refuses the other people's changes"). */
import type { Rec } from './records.ts'
import { chosenRecords, incoming, isChosen, sameRecord, type Incoming, type Records, type Shareable } from './shareParts.ts'
import type { PartFile } from './sharePartFile.ts'
import { answerId, type Answer, type Terms } from './shareTerms.ts'

/** One change to decide on: one record, or everything that came with one new thing. */
export interface Change { id: string; key: string; newItem: boolean; parts: Incoming[] }

export interface Sorted {
  /** Goes in now. */
  take: Incoming[]
  /** Waits for this person. */
  review: Change[]
}

const answerTo = (c: Incoming, ok: boolean): Answer => ({ collection: c.collection, id: c.theirs.id, at: c.theirs.updatedAt, ok })
export const answersTo = (change: Change, ok: boolean): Answer[] => change.parts.map((c) => answerTo(c, ok))

/** The keys of things that were new here, to give back to the person they came from. */
export const newKeys = <D>(app: Shareable<D>, terms: Terms, parts: Incoming[]): string[] =>
  [...new Set(parts.map((c) => c.key))].filter((key) => !isChosen(app, terms.choice, key) || parts.some((c) => c.newItem && c.key === key))

export function sortIncoming<D>(app: Shareable<D>, data: D, theirs: Records, terms: Terms): Sorted {
  const all = incoming(app, data, theirs, terms.choice)
  if (!terms.decide) return { take: all, review: [] }
  const refused = new Set(terms.answers.filter((a) => !a.ok).map(answerId))
  const take: Incoming[] = []
  const review = new Map<string, Change>()
  for (const c of all) {
    if (c.mine !== null && sameRecord(app, c.collection, c.mine, c.theirs)) { take.push(c); continue }
    if (refused.has(answerId(answerTo(c, false)))) continue
    const asOne = c.newItem || app.together?.includes(c.collection) === true
    const id = asOne ? 'all ' + c.key : c.collection + ' ' + c.theirs.id
    const change = review.get(id) ?? { id, key: c.key, newItem: c.newItem, parts: [] }
    change.parts.push(c)
    review.set(id, change)
  }
  return { take, review: [...review.values()] }
}

export type MarkState = 'waiting' | 'refused' | 'accepted'
/** Where one of my changes stands with the person who decides on it. */
export interface Mark { collection: string; id: string; state: MarkState; answer: Answer | null; record: Rec | null }

/** My changes the other person has yet to decide on, and their answers I have not seen. None when they do not decide. */
export function marksFrom<D>(app: Shareable<D>, data: D, part: PartFile, terms: Terms): Mark[] {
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
  const waiting = Object.entries(chosenRecords(app, data, terms.choice)).flatMap(([collection, records]) =>
    records.filter((r) => waits(collection, r)).map((r): Mark => ({ collection, id: r.id, state: 'waiting', answer: null, record: find(collection, r.id) })))
  const seen = new Set(terms.seen)
  const answers = part.answers.filter((a) => !seen.has(answerId(a))).map((a): Mark => ({ collection: a.collection, id: a.id, state: a.ok ? 'accepted' : 'refused', answer: a, record: find(a.collection, a.id) }))
  return [...waiting, ...answers]
}
