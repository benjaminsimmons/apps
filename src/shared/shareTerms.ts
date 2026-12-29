/** What one person agreed to share with another, as kept in `sharing.json`: what they get, whose changes count, and what
 * was decided so far. */
import type { Choice } from './shareParts.ts'

/** What was decided about one record as the other person changed it at `at`. */
export interface Answer { collection: string; id: string; at: string; ok: boolean }

export interface Terms {
  choice: Choice
  /** True when this person decides on the other's changes; false when the newest change wins. */
  decide: boolean
  /** The keys that came from the other person. */
  got: string[]
  /** What this person decided about the other's changes, oldest first. */
  answers: Answer[]
  /** The other person's answers this person has seen, by `answerId`. */
  seen: string[]
}

/** Refusals are kept longest: a forgotten one would be asked about again. */
const KEEP_REFUSED = 500
const KEEP_ACCEPTED = 100

export const answerId = (a: Pick<Answer, 'collection' | 'id' | 'at'>): string => [a.collection, a.id, a.at].join(' ')

export function newTerms(choice: Choice, decide: boolean): Terms {
  return { choice, decide, got: [], answers: [], seen: [] }
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
export const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [])

export function parseAnswers(value: unknown): Answer[] {
  return (Array.isArray(value) ? value : []).filter(isObject).flatMap((a) =>
    typeof a.collection === 'string' && typeof a.id === 'string' && typeof a.at === 'string' && typeof a.ok === 'boolean' ? [{ collection: a.collection, id: a.id, at: a.at, ok: a.ok }] : [])
}

/** Null when there are no terms, as in a share made before parts could be chosen. */
export function parseTerms(value: unknown): Terms | null {
  if (!isObject(value) || !isObject(value.choice)) return null
  return {
    choice: { all: value.choice.all === true, keys: strings(value.choice.keys) }, decide: value.decide === true,
    got: strings(value.got), answers: parseAnswers(value.answers), seen: strings(value.seen),
  }
}

/** The terms with these answers added, the newest answer to each change standing. */
export function withAnswers(terms: Terms, added: Answer[]): Terms {
  const ids = new Set(added.map(answerId))
  const all = [...terms.answers.filter((a) => !ids.has(answerId(a))), ...added]
  const keep = new Set([...all.filter((a) => !a.ok).slice(-KEEP_REFUSED), ...all.filter((a) => a.ok).slice(-KEEP_ACCEPTED)])
  return { ...terms, answers: all.filter((a) => keep.has(a)) }
}

/** The terms with things of theirs that came in, so changes to them go back. */
export function withGot(terms: Terms, keys: string[]): Terms {
  const join = (list: string[]) => [...new Set([...list, ...keys])]
  return keys.length === 0 ? terms : { ...terms, got: join(terms.got), choice: { ...terms.choice, keys: join(terms.choice.keys) } }
}

export function withSeen(terms: Terms, answers: Answer[]): Terms {
  return { ...terms, seen: [...new Set([...terms.seen, ...answers.map(answerId)])].slice(-(KEEP_REFUSED + KEEP_ACCEPTED)) }
}
