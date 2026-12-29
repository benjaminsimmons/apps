/** Sorting what came from one other person: what is taken straight away, and what waits for this person to
 * decide ("Apps: a main person who accepts or refuses the other people's changes"). */
import { incoming, type Incoming } from './shareIncoming.ts'
import { isChosen, sameRecord, type Records, type Shareable } from './shareParts.ts'
import { answerId, type Answer, type Terms } from './shareTerms.ts'

/** One change to decide on: one record, or everything that came with one new thing. */
export interface Change { id: string; key: string; newItem: boolean; parts: Incoming[] }

export interface Sorted {
  /** Goes in now. */
  take: Incoming[]
  /** Waits for this person. */
  review: Change[]
}

const answerTo = (c: Incoming, ok: boolean): Answer => ({ collection: c.collection, id: c.theirs.id, at: c.at, ok })
export const answersTo = (change: Change, ok: boolean): Answer[] => change.parts.map((c) => answerTo(c, ok))

/** The keys of things that were new here, to give back to the person they came from. */
export const newKeys = <D>(app: Shareable<D>, terms: Terms, parts: Incoming[]): string[] =>
  [...new Set(parts.map((c) => c.key))].filter((key) => !isChosen(app, terms.choice, key) || parts.some((c) => c.newItem && c.key === key))

/** What is mine and theirs alike is taken for its time. The rest goes in now, or waits for me when I decide. */
export function sortIncoming<D>(app: Shareable<D>, data: D, theirs: Records, terms: Terms, last: Records | null): Sorted {
  const take: Incoming[] = []
  const changes = new Map<string, Change>()
  for (const c of incoming(app, data, theirs, terms.choice, { last, decide: terms.decide })) {
    if (c.mine !== null && sameRecord(app, c.collection, c.mine, c.theirs)) { take.push(c); continue }
    const asOne = c.newItem || app.together?.includes(c.collection) === true
    const id = asOne ? 'all ' + c.key : c.collection + ' ' + c.theirs.id
    const change = changes.get(id) ?? { id, key: c.key, newItem: c.newItem, parts: [] }
    change.parts.push(c)
    changes.set(id, change)
  }
  // A refusal still counts once nobody decides. What goes together is asked about whole again when any part of it is new.
  const answered = new Set(terms.answers.filter((a) => terms.decide || !a.ok).map(answerId))
  const open = [...changes.values()].filter((change) => !change.parts.every((c) => answered.has(answerId(answerTo(c, false)))))
  return terms.decide ? { take, review: open } : { take: [...take, ...open.flatMap((c) => c.parts)], review: [] }
}
