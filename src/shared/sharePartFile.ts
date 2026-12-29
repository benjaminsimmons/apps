/** The file one other person gets: only what they were given, never a word about the rest. */
import { chosenKeys, type Records, type Shareable } from './shareParts.ts'
import type { Rec } from './records.ts'
import { sentRecords } from './shareSent.ts'
import { parseAnswers, strings, type Answer, type Terms } from './shareTerms.ts'

export interface PartFile {
  /** True when the person whose file it is decides on the other's changes. */
  decide: boolean
  /** The keys of what is in it. */
  keys: string[]
  answers: Answer[]
  records: Records
}

/** `sam@example.com` in `a@b.com-trip-planner.json` gives `a@b.com-trip-planner-for-sam@example.com.json`. */
export function partName(clear: string, email: string): string {
  return clear.replace(/\.json$/, '') + '-for-' + email.toLowerCase().replace(/[^a-z0-9.@_+-]/g, '_') + '.json'
}

/** `last` and `theirs` are as for `sentRecords`. */
export function partText<D>(app: Shareable<D>, data: D, terms: Terms, last: Records | null = null, theirs: Records | null = null): string {
  return JSON.stringify({ version: 1, part: true, decide: terms.decide, keys: chosenKeys(app, data, terms.choice), answers: terms.answers, records: sentRecords(app, data, terms, last, theirs) })
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

/** True when the file's owner decides on the other's changes. */
export function parseDecide(text: string): boolean {
  try {
    const value: unknown = JSON.parse(text)
    return isObject(value) && value.part === true && value.decide === true
  } catch {
    return false
  }
}

/** Null when the text is not such a file, for example an app's whole file. `check` reads records as the app does, so
 * nothing the app could not read comes in; it throws when they are not right. */
export function parsePart<D>(app: Shareable<D>, text: string, check: (records: Records) => Records): PartFile | null {
  const value: unknown = JSON.parse(text)
  if (!isObject(value) || value.part !== true) return null
  const from = isObject(value.records) ? value.records : {}
  const all = Object.entries(from).map(([name, list]) => ({ name, list: (Array.isArray(list) ? list : []).filter(isObject) }))
  const records = Object.fromEntries(all.map(({ name, list }) => [name, list.filter((r) => r.deleted !== true).map((r) => ({ ...app.fresh?.[name], ...r }) as unknown as Rec)]))
  // A deletion holds too little for the app to read, so it is read here.
  const gone = (name: string) => (all.find((a) => a.name === name)?.list ?? []).flatMap(({ id, updatedAt, deleted }): Rec[] =>
    deleted === true && typeof id === 'string' && typeof updatedAt === 'string' ? [{ id, updatedAt, deleted }] : [])
  const read = Object.fromEntries(Object.entries(check(records)).map(([name, list]) => [name, [...list, ...gone(name)]]))
  return { decide: value.decide === true, keys: strings(value.keys), answers: parseAnswers(value.answers), records: read }
}
