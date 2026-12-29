/** Which of an app's records one other person gets, and which of theirs may come in
 * ("Apps: choose what is shared with each person"). Pure: no screen, no Drive. */
import { mergeRecords, type Rec } from './records.ts'

/** An app's records by collection, for example `trips` and `bookings`. */
export type Records = Record<string, Rec[]>

/** One thing that can be ticked: a trip, a scenario, a list. */
export interface ShareItem { key: string; label: string }

/** How one app's data is split into things that can be ticked. */
export interface Shareable<D> {
  /** What can be ticked, in the order shown. Things that start unticked under "Everything" too are in `extras`. */
  items(data: D): ShareItem[]
  extras: ShareItem[]
  /** The keys of the things a record belongs to: an exercise can be in several plans. None for one that is never shared. */
  keysOf(collection: string, record: Rec, data: D): string[]
  /** Fields that stay each person's own, by collection, such as a task's My Day: never sent, and kept when a change comes in. */
  own?: Record<string, string[]>
  /** What those fields start as on a record that is new here, where the app needs them. */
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

const ownFields = <D>(app: Shareable<D>, collection: string): string[] => app.own?.[collection] ?? []

/** The record without the fields that stay the person's own. */
function outgoing<D>(app: Shareable<D>, collection: string, record: Rec): Rec {
  const own = ownFields(app, collection)
  return own.length === 0 ? record : Object.fromEntries(Object.entries(record).filter(([name]) => !own.includes(name))) as unknown as Rec
}

/** Their record with my own fields kept, or left out when I have none. */
function withOwn<D>(app: Shareable<D>, collection: string, theirs: Rec, mine: Rec | undefined): Rec {
  const mineOnly = Object.entries(mine ?? {}).filter(([name]) => ownFields(app, collection).includes(name))
  return { ...app.fresh?.[collection], ...outgoing(app, collection, theirs), ...Object.fromEntries(mineOnly) }
}

/** One text for the same value, whatever order its fields were saved in. */
function plain(value: unknown): string {
  return JSON.stringify(value, (_, v: unknown) => (typeof v === 'object' && v !== null && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v))
}

/** True when two copies say the same, apart from when they were changed and what stays each person's own. */
export function sameRecord<D>(app: Shareable<D>, collection: string, a: Rec, b: Rec): boolean {
  const text = (r: Rec) => plain({ ...outgoing(app, collection, r), updatedAt: '' })
  return text(a) === text(b)
}

/** The keys this person gets that are there now. */
export function chosenKeys<D>(app: Shareable<D>, data: D, choice: Choice): string[] {
  return [...app.items(data), ...app.extras].map((i) => i.key).filter((key) => isChosen(app, choice, key))
}

/** Only the records this person gets, deleted ones included so a deletion reaches them. */
export function chosenRecords<D>(app: Shareable<D>, data: D, choice: Choice): Records {
  return Object.fromEntries(Object.entries(app.toRecords(data)).map(([name, records]) =>
    [name, records.filter((r) => app.keysOf(name, r, data).some((key) => isChosen(app, choice, key))).map((r) => outgoing(app, name, r))]))
}

/** One record of theirs that is newer than mine, or that I do not have. `newItem` is true when what it belongs to is new here too. */
export interface Incoming { collection: string; key: string; newItem: boolean; theirs: Rec; mine: Rec | null }

/** Their newer records that may come in. One that belongs to something of mine they were not given is left out, so nobody
 * can change what they cannot see. `both` is my data with theirs, to find what a new record of theirs belongs to. */
export function incoming<D>(app: Shareable<D>, data: D, theirs: Records, choice: Choice): Incoming[] {
  const mine = app.toRecords(data)
  const both = app.withRecords(data, mergeAll(mine, theirs))
  // Everything of mine, deleted things too, so a private one is never opened to them by being deleted.
  const known = new Set([...app.extras.map((e) => e.key), ...Object.entries(mine).flatMap(([name, records]) => records.flatMap((r) => app.keysOf(name, r, data)))])
  return Object.entries(theirs).flatMap(([collection, records]) => !(collection in mine) ? [] : records.flatMap((record): Incoming[] => {
    const own = mine[collection].find((r) => r.id === record.id) ?? null
    if (own !== null && record.updatedAt <= own.updatedAt) return []
    if (own === null && record.deleted === true) return []
    const allowed = (key: string) => isChosen(app, choice, key) || !known.has(key)
    const key = app.keysOf(collection, record, both).find(allowed)
    if (key === undefined || (own !== null && !app.keysOf(collection, own, data).some(allowed))) return []
    return [{ collection, key, newItem: !known.has(key), theirs: record, mine: own }]
  }))
}

function mergeAll(mine: Records, theirs: Records): Records {
  return Object.fromEntries(Object.entries(mine).map(([name, records]) => [name, mergeRecords(records, theirs[name] ?? [])]))
}

/** The data with these records of theirs taken in. */
export function takeIn<D>(app: Shareable<D>, data: D, changes: Incoming[]): D {
  if (changes.length === 0) return data
  const records = app.toRecords(data)
  const theirs: Records = {}
  for (const c of changes) (theirs[c.collection] ??= []).push(withOwn(app, c.collection, c.theirs, records[c.collection].find((r) => r.id === c.theirs.id)))
  return app.withRecords(data, mergeAll(records, theirs))
}

/** The data with my version of each refused record saved again, later than theirs, so both copies go back to it. A refused
 * record I never had is left out here: it stays with them. */
export function putBack<D>(app: Shareable<D>, data: D, refused: Incoming[], now: Date): D {
  const records = app.toRecords(data)
  const later = (at: string) => new Date(Math.max(now.getTime(), Date.parse(at) + 1)).toISOString()
  const next = Object.fromEntries(Object.entries(records).map(([name, list]) => [name, list.map((r) => {
    const no = refused.find((c) => c.collection === name && c.mine !== null && c.theirs.id === r.id)
    return no === undefined ? r : { ...r, updatedAt: later(no.theirs.updatedAt) }
  })]))
  return refused.some((c) => c.mine !== null) ? app.withRecords(data, next) : data
}
