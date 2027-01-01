/** Two people's versions of one record put together, from the version both started with. Pure. */

type Fields = Record<string, unknown>

/** What a record needs that its shape does not say: fields kept whole, as their parts only make sense together, and the
 * longest a list may be. */
export interface Merging { whole?: string[]; atMost?: Record<string, number> }

/** One text for the same value, whatever order its fields were saved in. */
export function plain(value: unknown): string {
  return JSON.stringify(value, (_, v: unknown) => (isFields(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v))
}

const isFields = (v: unknown): v is Fields => typeof v === 'object' && v !== null && !Array.isArray(v)

/** What names each thing in a list: its id, or itself when it is text, numbered from its second time in the list. Null when they cannot be told apart. */
function namesOf(list: unknown[]): string[] | null {
  const times = new Map<string, number>()
  const nth = (text: string): string => {
    const n = (times.get(text) ?? 0) + 1
    times.set(text, n)
    return n === 1 ? text : text + '\n' + n
  }
  const names = list.map((v) => (typeof v === 'string' ? nth(v) : isFields(v) && typeof v.id === 'string' ? v.id : null))
  return names.includes(null) || new Set(names).size < names.length ? null : names as string[]
}

/** Theirs, with only what they changed since `last` put into mine. `clashes` are the fields both changed, where theirs is
 * kept: a field inside `inputs` is `inputs.age`. */
export function threeWay(theirs: Fields, last: Fields, mine: Fields, { whole = [], atMost = {} }: Merging = {}): { merged: Fields; clashes: string[] } {
  const clashes = new Set<string>()
  const list = (t: unknown[], l: unknown[], m: unknown[], path: string): unknown[] | null => {
    const [ts, ls, ms] = [namesOf(t), namesOf(l), namesOf(m)]
    if (ts === null || ls === null || ms === null) return null
    const kept = t.flatMap((v, i) => {
      const [inLast, inMine] = [ls.indexOf(ts[i]), ms.indexOf(ts[i])]
      return inMine >= 0 ? [value(v, l[inLast], m[inMine], path)] : inLast >= 0 ? [] : [v]
    })
    const added = m.filter((_, i) => !ts.includes(ms[i]) && !ls.includes(ms[i]))
    return kept.length + added.length > (atMost[path] ?? Infinity) ? null : [...kept, ...added]
  }
  const fields = (t: Fields, l: Fields, m: Fields, path: string): Fields =>
    Object.fromEntries([...new Set([...Object.keys(t), ...Object.keys(m)])].map((f) => [f, value(t[f], l[f], m[f], path === '' ? f : path === 'inputs' ? 'inputs.' + f : path)]).filter(([, v]) => v !== undefined))
  function value(t: unknown, l: unknown, m: unknown, path: string): unknown {
    if (plain(t) === plain(l)) return m
    if (plain(m) === plain(l) || plain(m) === plain(t)) return t
    if (!whole.includes(path)) {
      if (isFields(t) && isFields(l) && isFields(m)) return fields(t, l, m, path)
      if (Array.isArray(t) && Array.isArray(m)) {
        const both = list(t, Array.isArray(l) ? l : [], m, path)
        if (both !== null) return both
      }
    }
    clashes.add(path)
    return t
  }
  return { merged: fields(theirs, last, mine, ''), clashes: [...clashes] }
}
