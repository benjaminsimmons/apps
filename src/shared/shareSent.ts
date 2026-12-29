/** The records one other person is sent. */
import { chosenKeys, isChosen, justAfter, outgoing, sameRecord, type Records, type Shareable } from './shareParts.ts'
import { sortIncoming } from './shareReview.ts'
import type { Terms } from './shareTerms.ts'
import type { Rec } from './records.ts'

/** Only what this person was given. `last` is what they were last sent and `theirs` what they have, null when nothing.
 * - A deletion goes only for something they have, and says only which record it was.
 * - What reads the same as last time keeps its time, so changing what stays my own never counts as a change of theirs.
 * - While a change of theirs waits for me, they keep seeing the version it was made to. */
export function sentRecords<D>(app: Shareable<D>, data: D, terms: Terms, last: Records | null, theirs: Records | null): Records {
  const waiting = new Set((theirs === null ? [] : sortIncoming(app, data, theirs, terms, last).review).flatMap((c) => c.parts.map((p) => p.collection + ' ' + p.theirs.id)))
  const there = new Set(chosenKeys(app, data, terms.choice))
  return Object.fromEntries(Object.entries(app.toRecords(data)).map(([name, records]) => [name, records.flatMap((r): Rec[] => {
    const before = last?.[name]?.find((l) => l.id === r.id)
    const given = before !== undefined || theirs?.[name]?.some((t) => t.id === r.id) === true
    if (!app.keysOf(name, r, data).some((key) => there.has(key) || (given && isChosen(app, terms.choice, key)))) return []
    if (r.deleted === true && !given) return []
    const now: Rec = r.deleted === true ? { id: r.id, updatedAt: r.updatedAt, deleted: true } : outgoing(app, name, r)
    if (before === undefined) return [now]
    if (waiting.has(name + ' ' + r.id)) return [before]
    if (sameRecord(app, name, before, now)) return [{ ...now, updatedAt: afterRefusals(terms, name, before) }]
    // Older than what they were sent means another device of mine is ahead of this one.
    return [now.updatedAt < before.updatedAt ? before : now]
  })]))
}

/** The record's time, made later than any change to it that was refused, so theirs goes back to it. */
function afterRefusals(terms: Terms, collection: string, before: Rec): string {
  return terms.answers.filter((a) => !a.ok && a.collection === collection && a.id === before.id).reduce((at, a) => (a.at >= at ? justAfter(a.at) : at), before.updatedAt)
}
