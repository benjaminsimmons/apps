/** Which records of another person's may come in, and taking them in or putting mine back. */
import { mergeRecords, type Rec } from './records.ts'
import { isChosen, justAfter, outgoing, sameRecord, withOwn, type Choice, type Records, type Shareable } from './shareParts.ts'
import { threeWay } from './threeWay.ts'

/** One record of theirs that is newer than mine, or that I do not have. `newItem` is true when what it belongs to is new
 * here too. `at` is when they changed it. `theirs` is what mine would become, so what I changed since stays;
 * `clashes` are the fields we both changed, where theirs would replace mine. */
export interface Incoming { collection: string; key: string; newItem: boolean; at: string; theirs: Rec; mine: Rec | null; clashes?: string[] }

/** `last` is what I last sent them, null when nothing; `decide` is true when their changes wait for me. */
export interface Before { last: Records | null; decide: boolean }

/** Mine with only what they changed since I last sent it, or theirs whole when the two together are no record the app could read. */
function onlyTheirChanges<D>(app: Shareable<D>, data: D, collection: string, [theirs, last, mine]: Rec[]): { next: Rec; clashes: string[] } {
  const joins = app.joins?.[collection]
  const parts = [theirs, last, mine].map((r) => ({ ...outgoing(app, collection, r), updatedAt: '', ...(joins !== undefined && { [joins.times]: undefined }) }))
  const { merged, clashes } = threeWay(parts[0], parts[1], parts[2], app.merging)
  const put = { ...merged, updatedAt: theirs.updatedAt } as Rec
  const next = joins === undefined ? put : { ...joins.stamp(mine, put, new Date(theirs.updatedAt)), updatedAt: theirs.updatedAt }
  const alone = Object.fromEntries(Object.keys(app.toRecords(data)).map((name) => [name, name === collection ? [withOwn(app, name, next, mine)] : []]))
  if (!app.readable(app.withRecords(data, alone))) return { next: theirs, clashes: Object.keys(app.words[collection].fields) }
  return { next: sameRecord(app, collection, next, theirs) ? next : { ...next, updatedAt: justAfter(theirs.updatedAt) }, clashes }
}

/** Their newer records that may come in. One that belongs to something of mine they were not given is left out, so nobody
 * can change what they cannot see. */
export function incoming<D>(app: Shareable<D>, data: D, theirs: Records, choice: Choice, { last, decide }: Before): Incoming[] {
  const mine = app.toRecords(data)
  const find = (records: Records | null, collection: string, id: string) => records?.[collection]?.find((r) => r.id === id) ?? null
  // A deletion says only which record went, so the rest is read from mine; one of something I never had says nothing.
  const read: Records = Object.fromEntries(Object.entries(mine).map(([name]) => [name, (theirs[name] ?? []).flatMap((r) => {
    const own = find(mine, name, r.id)
    return r.deleted !== true ? [r] : own === null ? [] : [{ ...own, deleted: true, updatedAt: r.updatedAt }]
  })]))
  // My data with all of theirs, to find what a new record of theirs belongs to.
  const both = app.withRecords(data, Object.fromEntries(Object.entries(mine).map(([name, records]) => [name, [...records.filter((r) => find(read, name, r.id) === null), ...read[name]]])))
  // Everything of mine, deleted things too, so a private one is never opened to them by being deleted.
  const known = new Set([...app.extras.map((e) => e.key), ...Object.entries(mine).flatMap(([name, records]) => records.flatMap((r) => app.keysOf(name, r, data)))])
  const found = Object.entries(read).flatMap(([collection, records]) => records.flatMap((record): Incoming[] => {
    const own = find(mine, collection, record.id)
    const sent = find(last, collection, record.id)
    const allowed = (key: string) => isChosen(app, choice, key) || !known.has(key)
    const key = app.keysOf(collection, record, both).find(allowed)
    if (key === undefined || (own !== null && !app.keysOf(collection, own, data).some(allowed))) return []
    const change = { collection, key, newItem: !known.has(key), at: record.updatedAt, mine: own }
    if (own === null) return [{ ...change, theirs: record }]
    const joins = app.joins?.[collection]
    if (!decide && joins !== undefined && own.deleted !== true && record.deleted !== true) {
      const both = joins.join(own, record)
      return sameRecord(app, collection, own, both) && both.updatedAt <= own.updatedAt ? [] : [{ ...change, theirs: both }]
    }
    // While I decide, a change of theirs is not lost by my changing the same record; deleting it does settle it.
    const merge = decide && sent !== null && [own, sent, record].every((r) => r.deleted !== true)
    const { next, clashes } = merge ? onlyTheirChanges(app, data, collection, [record, sent, own]) : { next: record, clashes: [] }
    if (sameRecord(app, collection, own, next)) return next.updatedAt > own.updatedAt ? [{ ...change, theirs: next }] : []
    // Changing only what stays my own does not make mine the newer one.
    const since = sent !== null && own.deleted !== true && (decide || sameRecord(app, collection, own, sent)) ? sent.updatedAt : own.updatedAt
    return record.updatedAt > since ? [{ ...change, theirs: next, clashes }] : []
  }))
  // Something of theirs that I deleted comes back when a change of theirs needs it. Those found are looked through too.
  for (const c of found) {
    for (const need of c.theirs.deleted === true ? [] : app.needs?.(c.collection, c.theirs) ?? []) {
      const [own, record] = [find(mine, need.collection, need.id), find(read, need.collection, need.id)]
      if (own?.deleted !== true || record === null || record.deleted === true || found.some((f) => f.collection === need.collection && f.theirs.id === need.id)) continue
      found.push({ collection: need.collection, key: c.key, newItem: c.newItem, at: record.updatedAt, theirs: record, mine: own })
    }
  }
  return found
}

/** The data with these records of theirs taken in, each later than mine. */
export function takeIn<D>(app: Shareable<D>, data: D, changes: Incoming[]): D {
  if (changes.length === 0) return data
  const records = app.toRecords(data)
  const theirs: Records = {}
  for (const c of changes) {
    const own = records[c.collection].find((r) => r.id === c.theirs.id)
    const updatedAt = own !== undefined && own.updatedAt >= c.theirs.updatedAt ? justAfter(own.updatedAt) : c.theirs.updatedAt
    ;(theirs[c.collection] ??= []).push({ ...withOwn(app, c.collection, c.theirs, own), updatedAt })
  }
  const next = app.withRecords(data, Object.fromEntries(Object.entries(records).map(([name, list]) => [name, mergeRecords(list, theirs[name] ?? [])])))
  return app.tidy?.(next) ?? next
}

/** The data with my version of each refused record saved again, later than theirs, so both copies go back to it. A refused
 * record I never had is left out here: it stays with them. */
export function putBack<D>(app: Shareable<D>, data: D, refused: Incoming[], now: Date): D {
  const records = app.toRecords(data)
  const later = (at: string) => (now.toISOString() > at ? now.toISOString() : justAfter(at))
  const next = Object.fromEntries(Object.entries(records).map(([name, list]) => [name, list.map((r) => {
    const no = refused.find((c) => c.collection === name && c.mine !== null && c.theirs.id === r.id)
    if (no === undefined) return r
    const updatedAt = later(no.at > r.updatedAt ? no.at : r.updatedAt)
    // Timed after theirs, so a copy that joins both goes back to mine.
    return { ...(app.joins?.[name]?.stamp(no.theirs, r, new Date(updatedAt)) ?? r), updatedAt }
  })]))
  return refused.some((c) => c.mine !== null) ? app.withRecords(data, next) : data
}
