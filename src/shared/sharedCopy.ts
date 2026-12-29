/** Reading another person's file, and the terms it is read on. */
import { isChosen, type Records, type Shareable } from './shareParts.ts'
import { parsePart, type PartFile } from './sharePartFile.ts'
import { newTerms, type Terms } from './shareTerms.ts'
import type { Sharee } from './sharingList.ts'
import type { Saving } from './useSavedData.ts'

/** How an app's data is read and split, for sharing. */
export interface ShareApp<D> { app: Shareable<D>; saving: Pick<Saving<D>, 'parse' | 'serialise' | 'empty'> }

/** One other person's file, read. `part` is null for an app's whole file, from a share made before parts could be chosen. */
export interface ReadCopy { email: string; records: Records; part: PartFile | null }

/** The records in the file someone was last sent; null when there is none, or it cannot be read. */
export const lastSent = <D>(shared: ShareApp<D>, text: string | null): Records | null => (text === null ? null : readCopy(shared, '', text)?.part?.records ?? null)

/** Null when the file cannot be read as this app's. */
export function readCopy<D>({ app, saving }: ShareApp<D>, email: string, text: string): ReadCopy | null {
  const check = (records: Records) => {
    const empty = saving.empty(new Date(0))
    return app.toRecords(saving.parse(saving.serialise(app.withRecords(empty, { ...app.toRecords(empty), ...records }))))
  }
  try {
    const part = parsePart(app, text, check)
    return { email, part, records: part === null ? app.toRecords(saving.parse(text)) : part.records }
  } catch {
    return null
  }
}

/** The terms with this person; a share made before parts could be chosen gives everything, in the app that had them. */
export function termsWith<D>(app: Shareable<D>, sharee: Sharee | null, copy: ReadCopy | null): Terms {
  if (sharee?.terms !== undefined) return sharee.terms
  const everything = app.wholeBefore === true && (sharee !== null || copy?.part === null)
  return newTerms(everything ? { all: true, keys: app.extras.map((e) => e.key) } : { all: false, keys: [] }, false)
}

const alone = <D>(app: Shareable<D>): string[] => [...(app.single ?? []), ...app.extras.map((e) => e.key)]
const theirKeys = <D>(app: Shareable<D>, copy: ReadCopy, empty: D): string[] => copy.part?.keys ?? app.items(app.withRecords(empty, copy.records)).map((i) => i.key)

/** What is shared back when a share is accepted: whatever of theirs is already here, so changes go both ways again. The
 * things everyone has, such as this week, are left for the person to tick unless they were shared before. */
export function replyTerms<D>({ app, saving }: ShareApp<D>, data: D, text: string, before: Sharee | null): Terms {
  const copy = readCopy({ app, saving }, '', text)
  if (copy === null) return newTerms({ all: false, keys: [] }, false)
  const here = new Set(app.items(data).map((i) => i.key))
  const keys = theirKeys(app, copy, saving.empty(new Date(0))).filter((key) => here.has(key) && (before !== null || !alone(app).includes(key)))
  return newTerms({ all: false, keys }, false)
}

/** What they share that this person has their own of and has not ticked, so the two are kept apart. */
export function keptApart<D>(app: Shareable<D>, data: D, copy: ReadCopy, terms: Terms): string[] {
  const keys = (copy.part?.keys ?? []).filter((key) => alone(app).includes(key) && !isChosen(app, terms.choice, key))
  return [...app.items(data), ...app.extras].filter((i) => keys.includes(i.key)).map((i) => i.label)
}
