/** How an app's records are split into parts, and which one other person gets
 * ("Apps: choose what is shared with each person"). Pure: no screen, no Drive. */
import type { Rec } from './records.ts'
import { plain, type Merging } from './threeWay.ts'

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
  /** How two people's changes to one record go together. */
  merging?: Merging
  /** Collections whose records keep a time for each thing inside them, in the field `times`. While nobody decides, `join` puts two
   * copies together, keeping both people's changes; `stamp` times what differs from `before`. */
  joins?: Record<string, { times: string; join(mine: Rec, theirs: Rec): Rec; stamp(before: Rec, after: Rec, now: Date): Rec }>
  /** True when the app could read this data back. */
  readable(data: D): boolean
  /** The records of collections in `together` that one needs, such as a plan's exercises. */
  needs?(collection: string, record: Rec): { collection: string; id: string }[]
  /** Puts the data right once a change of theirs is in, such as the same item saved by both. */
  tidy?(data: D): D
  toRecords(data: D): Records
  /** The app's data with these records, everything else as it was. */
  withRecords(data: D, records: Records): D
}

/** An app's `readable`, from how it reads and writes its file. */
export function canRead<D>(parse: (text: string) => D, write: (data: D) => string): (data: D) => boolean {
  return (data) => { try { parse(write(data)); return true } catch { return false } }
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
export function withOwn<D>(app: Shareable<D>, collection: string, theirs: Rec, mine: Rec | undefined): Rec {
  const mineOnly = Object.entries(mine ?? {}).filter(([field]) => !isSent(app, collection, field))
  return { ...app.fresh?.[collection], ...outgoing(app, collection, theirs), ...Object.fromEntries(mineOnly) }
}

/** True when two copies say the same, apart from when they were changed and what stays each person's own. */
export function sameRecord<D>(app: Shareable<D>, collection: string, a: Rec, b: Rec): boolean {
  if (a.deleted === true || b.deleted === true) return a.deleted === b.deleted
  const times = app.joins?.[collection]?.times
  const text = (r: Rec) => plain({ ...outgoing(app, collection, r), updatedAt: '', deleted: false, ...(times !== undefined && { [times]: '' }) })
  return text(a) === text(b)
}

/** The keys this person gets that are there now. */
export function chosenKeys<D>(app: Shareable<D>, data: D, choice: Choice): string[] {
  return [...app.items(data), ...app.extras].map((i) => i.key).filter((key) => isChosen(app, choice, key))
}

/** A time just after another. */
export const justAfter = (at: string): string => new Date(Date.parse(at) + 1).toISOString()
