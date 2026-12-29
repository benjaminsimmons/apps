/** Saying in words what another person changed. */
import type { Incoming } from './shareIncoming.ts'
import type { Shareable } from './shareParts.ts'
import type { Change } from './shareReview.ts'
import type { Rec } from './records.ts'

const LONGEST = 80

export function recordName<D>(app: Shareable<D>, collection: string, record: Rec | null): string {
  const fields = (record ?? {}) as Record<string, unknown>
  const name = [fields.name, fields.title].find((v) => typeof v === 'string' && v !== '')
  const one = app.words[collection]?.one ?? 'item'
  return typeof name === 'string' ? name : one.charAt(0).toUpperCase() + one.slice(1)
}

/** Null for a list or anything else too long to show. */
function inWords(value: unknown): string | null {
  if (value === undefined || value === null || value === '') return 'nothing'
  if (typeof value === 'boolean') return value ? 'yes' : 'no'
  if (typeof value === 'number') return value.toLocaleString('en-AU')
  if (typeof value !== 'string') return null
  return value.length > LONGEST ? value.slice(0, LONGEST).trimEnd() + '…' : value
}

/** The record's fields, those inside `inputs` as `inputs.age`. */
function flat(record: Rec): Record<string, unknown> {
  const { inputs, ...rest } = record as Rec & { inputs?: Record<string, unknown> }
  return { ...rest, ...Object.fromEntries(Object.entries(inputs ?? {}).map(([name, v]) => ['inputs.' + name, v])) }
}

function differences<D>(app: Shareable<D>, { collection, mine, theirs, clashes }: Incoming): string[] {
  if (theirs.deleted === true) return ['Deleted by them']
  const words = app.words[collection]
  if (mine === null) return ['New ' + (words?.one ?? 'item')]
  if (mine.deleted === true) return ['Brings back what you deleted']
  const [before, after] = [flat(mine), flat(theirs)]
  // An absent yes-or-no is a no, and an absent text or list is empty, so neither counts as a change.
  const changed = Object.entries(words?.fields ?? {}).filter(([name]) => JSON.stringify(before[name] || null) !== JSON.stringify(after[name] || null))
  const lines = changed.map(([name, label]) => {
    const [was, now] = [inWords(before[name] ?? (typeof after[name] === 'boolean' ? false : undefined)), inWords(after[name] ?? (typeof before[name] === 'boolean' ? false : undefined))]
    return (was === null || now === null || was === now ? label + ' changed' : label + ': ' + was + ', now ' + now) + (clashes?.includes(name) === true ? ' (you changed this too)' : '')
  })
  return lines.length > 0 ? [...new Set(lines)] : ['Changed']
}

const count = (n: number, one: string) => n + ' ' + one + (n === 1 ? '' : 's')

/** What a change is about, what it belongs to when that is something else, and what is different. */
export function changeText<D>(app: Shareable<D>, change: Change, labels: { key: string; label: string }[]): { title: string; within: string; lines: string[] } {
  const first = change.parts.find((c) => c.theirs.id === change.key) ?? change.parts[0]
  const title = recordName(app, first.collection, first.theirs.deleted === true ? first.mine ?? first.theirs : first.theirs)
  const label = labels.find((i) => i.key === change.key)?.label ?? ''
  const within = label === title || first.theirs.id === change.key ? '' : label
  const rest = change.parts.filter((c) => c !== first)
  if (!change.newItem) {
    return { title, within, lines: [...differences(app, first), ...rest.flatMap((c) => differences(app, c).map((line) => recordName(app, c.collection, c.theirs) + ': ' + line))] }
  }
  const kinds = new Map<string, number>()
  for (const c of rest) kinds.set(c.collection, (kinds.get(c.collection) ?? 0) + 1)
  const inside = [...kinds].map(([name, n]) => count(n, app.words[name]?.one ?? 'item'))
  return { title, within: '', lines: ['New ' + (app.words[first.collection]?.one ?? 'item') + (inside.length > 0 ? ', with ' + inside.join(' and ') : '')] }
}
