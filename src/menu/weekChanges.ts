/** Two people, or two devices, changing the week at once: each tick, extra item, picked meal and date keeps its own change
 * time, so both sets of changes are kept and only the newest change to the same thing wins. Pure. */
import { justAfter } from '../shared/shareParts.ts'
import { plain } from '../shared/threeWay.ts'
import { fitDays } from './weekLists.ts'
import { MAX_DAYS, type MenuData, type Week } from './types.ts'

const TICKED = ['have', 'extras'] as const
const PICKED = ['mealIds', 'breakfastIds', 'lunchIds'] as const

const count = (ids: string[], id: string): number => ids.filter((i) => i === id).length

/** Everything in a week that can change by itself: a picked meal by how many days it is on, and each list by its order. */
function partsOf(week: Week | undefined): Map<string, unknown> {
  if (week === undefined) return new Map()
  return new Map<string, unknown>([
    ['start', week.start], ['byHand', week.byHand], ['begun', week.begun], ['size', week.size],
    ...Object.entries(week.haveDays ?? {}).map(([key, days]): [string, unknown] => ['haveDays:' + key, days]),
    ...Object.entries(week.bestBefore).map(([key, date]): [string, unknown] => ['bestBefore:' + key, date]),
    ...TICKED.flatMap((f) => (week[f] ?? []).map((v): [string, unknown] => [f + ':' + v, true])),
    ...PICKED.flatMap((f) => [[f, week[f] ?? []] as [string, unknown], ...(week[f] ?? []).map((id): [string, unknown] => [f + ':' + id, count(week[f] ?? [], id)])]),
  ])
}

function differing(a: Map<string, unknown>, b: Map<string, unknown>): string[] {
  return [...new Set([...a.keys(), ...b.keys()])].filter((key) => plain(a.get(key)) !== plain(b.get(key)))
}

const later = (a: string, b: string): string => (a > b ? a : b)

/** `after` with the time of everything that is not as it was in `before`, always later than the last change to the same thing. */
export function stampWeek(before: Week | undefined, after: Week, now: Date): Week {
  const at = now.toISOString()
  const was = before?.changed ?? {}
  const keys = differing(partsOf(before), partsOf(after))
  const changed = Object.fromEntries([
    ...Object.entries(was),
    ...keys.map((key) => [key, was[key] === undefined ? at : later(at, justAfter(was[key]))]),
  ]) as Record<string, string>
  const updatedAt = before === undefined || keys.length === 0 ? after.updatedAt : later(after.updatedAt, justAfter(before.updatedAt))
  return { ...after, updatedAt, changed }
}

/** The data after one change, with the times of what it changed in the week. */
export function stampWeeks(before: MenuData, after: MenuData, now: Date): MenuData {
  if (after.weeks === before.weeks) return after
  return { ...after, weeks: after.weeks.map((week) => {
    const was = before.weeks.find((w) => w.id === week.id)
    if (week === was) return week
    // A backup, an answer or an undo can bring an older copy; a week that was started stays started.
    const kept = was?.begun === true && was.deleted !== true && week.deleted !== true ? { ...week, begun: true as const } : week
    // A removed week keeps nothing of what was in it.
    if (week.deleted === true) return withoutTimes(stampWeek(was, week, now))
    return stampWeek(was?.deleted === true ? { ...was, mealIds: [], bestBefore: {} } : was, kept, now)
  }) }
}

/** A week read from a backup or an AI's answer: it is taken whole, not joined with this one. */
export function withoutTimes(week: Week): Week {
  const whole = { ...week }
  delete whole.changed
  return whole
}

/** True for the same week saying the same, whenever it was changed. */
export function saysTheSame(a: Week, b: Week): boolean {
  return plain({ ...withoutTimes(a), updatedAt: '' }) === plain({ ...withoutTimes(b), updatedAt: '' })
}

/** Two copies of one week with both sets of changes. When either has no times, such as one from an older version, the newer
 * copy is kept. */
export function joinWeek(mine: Week, theirs: Week): Week {
  const newest = theirs.updatedAt > mine.updatedAt ? theirs : mine
  if (mine.deleted === true || theirs.deleted === true || mine.changed === undefined || theirs.changed === undefined) return newest
  // Ties go the same way on every device.
  const rank = (w: Week): string => w.updatedAt + ' ' + plain(w)
  const [base, other] = rank(theirs) > rank(mine) ? [theirs, mine] : [mine, theirs]
  const times = base.changed ?? {}
  const otherTimes = other.changed ?? {}
  const newer = (keys: string[]): Week => {
    const [a, b] = [otherTimes, times].map((t) => keys.reduce((latest, key) => later(latest, t[key] ?? ''), ''))
    return a > b ? other : base
  }
  const from = (key: string): Week => newer([key])
  /** A tick and the days it covers are one thing. */
  const ticked = (key: string): Week => newer(['have:' + key, 'haveDays:' + key])
  const both = (f: typeof TICKED[number]): string[] => [...new Set([...(base[f] ?? []), ...(other[f] ?? [])])]
  const joined: Week = { ...base, start: from('start').start, byHand: from('byHand').byHand, bestBefore: {} }
  for (const key of Object.keys({ ...base.bestBefore, ...other.bestBefore })) {
    const week = from('bestBefore:' + key)
    if (key in week.bestBefore) joined.bestBefore[key] = week.bestBefore[key]
  }
  if (base.begun === true || other.begun === true) joined.begun = true
  const size = from('size').size
  if (size === undefined) delete joined.size
  else joined.size = size
  joined.have = both('have').filter((key) => ticked(key).have?.includes(key) === true)
  joined.extras = both('extras').filter((id) => from('extras:' + id).extras?.includes(id) === true)
  const haveDays = Object.fromEntries(joined.have.flatMap((key) => { const days = ticked(key).haveDays?.[key]; return days === undefined ? [] : [[key, days]] }))
  if (Object.keys(haveDays).length === 0) delete joined.haveDays
  else joined.haveDays = haveDays
  for (const f of PICKED) {
    const order = from(f)
    const ids: string[] = []
    for (const id of [...(order[f] ?? []), ...((order === base ? other : base)[f] ?? [])]) {
      if (count(ids, id) < count(from(f + ':' + id)[f] ?? [], id)) ids.push(id)
    }
    joined[f] = fitDays(ids, '', MAX_DAYS)
  }
  for (const f of [...TICKED, 'breakfastIds', 'lunchIds'] as const) if (joined[f]?.length === 0) delete joined[f]
  const changed = { ...times }
  for (const [key, time] of Object.entries(otherTimes)) changed[key] = later(time, times[key] ?? '')
  if (differing(partsOf(base), partsOf(joined)).length === 0 && base.updatedAt >= other.updatedAt) return { ...base, changed }
  // Later than both, so each person's and each device's copy takes it.
  return { ...joined, updatedAt: justAfter(newest.updatedAt), changed }
}

/** Every week of both, each joined. */
export function joinWeeks(mine: Week[], theirs: Week[]): Week[] {
  return [...mine.map((m) => { const t = theirs.find((w) => w.id === m.id); return t === undefined ? m : joinWeek(m, t) }), ...theirs.filter((t) => !mine.some((m) => m.id === t.id))]
}
