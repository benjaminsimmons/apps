/** Which of an app's records one other person gets, and which of theirs may come in
 * ("Apps: choose what is shared with each person"). Pure: no screen, no Drive. */
import { mergeRecords, type Rec } from './records.ts'

/** An app's records by collection, for example `trips` and `bookings`. */
export type Records = Record<string, Rec[]>

/** One thing that can be ticked: a trip, a scenario, a list. */
export interface ShareItem { key: string; label: string }

/** Says of every field of a record whether it is sent. A field left out does not compile, so none is sent by accident. */
export type Sends<T> = Record<Exclude<keyof T, keyof Rec>, boolean>

/** How one app's data is split into things that can be ticked. */
export interface Shareable<D> {
  /** What can be ticked, in the order shown. Things that start unticked under "Everything" too are in `extras`. */
  items(data: D): ShareItem[]
  extras: ShareItem[]
  /** The keys of the things a record belongs to: an exercise can be in several plans. None for one that is never shared. */
  keysOf(collection: string, record: Rec, data: D): string[]
  /** The fields of each collection, by `Sends`: true for one that is sent. Any other, such as a task's My Day or one a later
   * version adds, stays each person's own: never sent, and kept when a change comes in. */
  sends: Record<string, Record<string, boolean>>
  /** What a person's own fields start as on a record that is new here, where the app needs them. */
  fresh?: Record<string, object>
  /** Keys both people have from the start, such as this week's menu, so each has to tick it before theirs and mine become one. */
  single?: string[]
  /** Collections whose records are decided on together, as one change for each key, because they need each other. */
  together?: string[]
  /** True when this app could be shared before parts could be chosen, so a share with no terms gives everything. */
  wholeBefore?: true
  /** What one record of each collection is called, and the names of the fields a person knows; a field inside `inputs` is `inputs.age`. */
  words: Record<string, { one: string; fields: Record<string, string> }>
  toRecords(data: D): Records
  /** The app's data with these records, everything else as it was. */
  withRecords(data: D, records: Records): D
}

/** What one person gets: every item now and later, or only `keys`. Extras are always in `keys` when ticked. */
export interface Choice { all: boolean; keys: string[] }

const isExtra = <D>(app: Shareable<D>, key: string): boolean => app.extras.some((e) => e.key === key)

export function isChosen<D>(app: Shareable<D>, choice: Choice, key: string): boolean {
  return choice.keys.includes(key) || (choice.all && !isExtra(app, key))
}

const isSent = <D>(app: Shareable<D>, collection: string, field: string): boolean => ['id', 'updatedAt', 'deleted'].includes(field) || app.sends[collection]?.[field] === true

/** The record without the fields that stay the person's own. */
export function outgoing<D>(app: Shareable<D>, collection: string, record: Rec): Rec {
  return Object.fromEntries(Object.entries(record).filter(([field]) => isSent(app, collection, field))) as unknown as Rec
}

/** Their record with my own fields kept, or left out when I have none. */
function withOwn<D>(app: Shareable<D>, collection: string, theirs: Rec, mine: Rec | undefined): Rec {
  const mineOnly = Object.entries(mine ?? {}).filter(([field]) => !isSent(app, collection, field))
  return { ...app.fresh?.[collection], ...outgoing(app, collection, theirs), ...Object.fromEntries(mineOnly) }
}

/** One text for the same value, whatever order its fields were saved in. */
function plain(value: unknown): string {
  return JSON.stringify(value, (_, v: unknown) => (typeof v === 'object' && v !== null && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v))
}

/** True when two copies say the same, apart from when they were changed and what stays each person's own. */
export function sameRecord<D>(app: Shareable<D>, collection: string, a: Rec, b: Rec): boolean {
  if (a.deleted === true || b.deleted === true) return a.deleted === b.deleted
  const text = (r: Rec) => plain({ ...outgoing(app, collection, r), updatedAt: '', deleted: false })
  return text(a) === text(b)
}

/** The keys this person gets that are there now. */
export function chosenKeys<D>(app: Shareable<D>, data: D, choice: Choice): string[] {
  return [...app.items(data), ...app.extras].map((i) => i.key).filter((key) => isChosen(app, choice, key))
}

/** A time just after another. */
export const justAfter = (at: string): string => new Date(Date.parse(at) + 1).toISOString()

/** One record of theirs that is newer than mine, or that I do not have. `newItem` is true when what it belongs to is new
 * here too. `at` is when they changed it. `theirs` is what mine would become, so what I changed since stays. */
export interface Incoming { collection: string; key: string; newItem: boolean; at: string; theirs: Rec; mine: Rec | null }

/** `last` is what I last sent them, null when nothing; `decide` is true when their changes wait for me. */
export interface Before { last: Records | null; decide: boolean }

/** Mine with only what they changed since I last sent it. */
function onlyTheirChanges(theirs: Rec, last: Rec, mine: Rec): Rec {
  const [t, l, m] = [theirs, last, mine] as unknown as Record<string, unknown>[]
  const fields = [...new Set([...Object.keys(t), ...Object.keys(m)])].filter((f) => f !== 'updatedAt')
  const merged = Object.fromEntries(fields.map((f) => [f, plain(t[f]) === plain(l[f]) ? m[f] : t[f]]).filter(([, v]) => v !== undefined))
  return { ...merged, updatedAt: theirs.updatedAt } as Rec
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
  return Object.entries(read).flatMap(([collection, records]) => records.flatMap((record): Incoming[] => {
    const own = find(mine, collection, record.id)
    const sent = find(last, collection, record.id)
    const allowed = (key: string) => isChosen(app, choice, key) || !known.has(key)
    const key = app.keysOf(collection, record, both).find(allowed)
    if (key === undefined || (own !== null && !app.keysOf(collection, own, data).some(allowed))) return []
    const change = { collection, key, newItem: !known.has(key), at: record.updatedAt, mine: own }
    if (own === null) return [{ ...change, theirs: record }]
    const mineSent = outgoing(app, collection, own)
    // While I decide, a change of theirs is not lost by my changing the same record; deleting it does settle it.
    const merge = decide && sent !== null && [own, sent, record].every((r) => r.deleted !== true)
    const merged = merge ? onlyTheirChanges(outgoing(app, collection, record), sent, mineSent) : record
    const next = merge && !sameRecord(app, collection, merged, record) ? { ...merged, updatedAt: justAfter(record.updatedAt) } : merged
    if (sameRecord(app, collection, own, next)) return next.updatedAt > own.updatedAt ? [{ ...change, theirs: next }] : []
    // Changing only what stays my own does not make mine the newer one.
    const since = sent !== null && own.deleted !== true && (decide || sameRecord(app, collection, own, sent)) ? sent.updatedAt : own.updatedAt
    return record.updatedAt > since ? [{ ...change, theirs: next }] : []
  }))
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
  return app.withRecords(data, Object.fromEntries(Object.entries(records).map(([name, list]) => [name, mergeRecords(list, theirs[name] ?? [])])))
}

/** The data with my version of each refused record saved again, later than theirs, so both copies go back to it. A refused
 * record I never had is left out here: it stays with them. */
export function putBack<D>(app: Shareable<D>, data: D, refused: Incoming[], now: Date): D {
  const records = app.toRecords(data)
  const later = (at: string) => (now.toISOString() > at ? now.toISOString() : justAfter(at))
  const next = Object.fromEntries(Object.entries(records).map(([name, list]) => [name, list.map((r) => {
    const no = refused.find((c) => c.collection === name && c.mine !== null && c.theirs.id === r.id)
    return no === undefined ? r : { ...r, updatedAt: later(no.at > r.updatedAt ? no.at : r.updatedAt) }
  })]))
  return refused.some((c) => c.mine !== null) ? app.withRecords(data, next) : data
}
