/** Two people, or two devices, changing the week at once: each tick, extra item, picked meal and date keeps its own change
 * time, so both sets of changes are kept and only the newest change to the same thing wins. Pure. */
import { justAfter } from '../shared/shareParts.ts'
import { plain } from '../shared/threeWay.ts'
import { WEEK_SIZE, type MenuData, type Week } from './types.ts'

/** A device that has been away longer than this is merged by its newest change only, so the times do not pile up. */
const KEPT_MS = 30 * 24 * 60 * 60 * 1000
const TICKED = ['have', 'extras'] as const
const PICKED = ['mealIds', 'breakfastIds', 'lunchIds'] as const

const count = (ids: string[], id: string): number => ids.filter((i) => i === id).length

/** Everything in a week that can change by itself: a picked meal by how many days it is on, and each list by its order. */
function partsOf(week: Week | undefined): Map<string, unknown> {
  if (week === undefined) return new Map()
  return new Map<string, unknown>([
    ['start', week.start], ['byHand', week.byHand],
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
  const from = new Date(now.getTime() - KEPT_MS).toISOString()
  const was = before?.changed ?? {}
  const keys = differing(partsOf(before), partsOf(after))
  const changed = Object.fromEntries([
    ...Object.entries(was).filter(([, time]) => time >= from),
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
    return week === was ? week : stampWeek(was?.deleted === true ? { ...was, mealIds: [], bestBefore: {} } : was, week, now)
  }) }
}

/** A week read from a backup or an AI's answer: it is taken whole, not joined with this one. */
export function withoutTimes(week: Week): Week {
  const whole = { ...week }
  delete whole.changed
  return whole
}

/** Two copies of one week with both sets of changes. When either has no times, such as one from an older version, the newer copy is kept. */
export function joinWeek(mine: Week, theirs: Week): Week {
  const [newer, older] = theirs.updatedAt > mine.updatedAt ? [theirs, mine] : [mine, theirs]
  if (newer.deleted === true || older.deleted === true || newer.changed === undefined || older.changed === undefined) return newer
  const [times, oldTimes] = [newer.changed, older.changed]
  const from = (key: string): Week => ((oldTimes[key] ?? '') > (times[key] ?? '') ? older : newer)
  const both = (f: typeof TICKED[number] | typeof PICKED[number]): string[] => [...new Set([...(newer[f] ?? []), ...(older[f] ?? [])])]
  const joined: Week = { ...newer, start: from('start').start, byHand: from('byHand').byHand, bestBefore: {} }
  for (const key of Object.keys({ ...newer.bestBefore, ...older.bestBefore })) {
    const week = from('bestBefore:' + key)
    if (key in week.bestBefore) joined.bestBefore[key] = week.bestBefore[key]
  }
  for (const f of TICKED) joined[f] = both(f).filter((v) => from(f + ':' + v)[f]?.includes(v) === true)
  for (const f of PICKED) {
    const order = from(f)
    const ids: string[] = []
    for (const id of [...(order[f] ?? []), ...((order === newer ? older : newer)[f] ?? [])]) {
      if (count(ids, id) < count(from(f + ':' + id)[f] ?? [], id) && ids.length < WEEK_SIZE) ids.push(id)
    }
    joined[f] = ids
  }
  for (const f of [...TICKED, 'breakfastIds', 'lunchIds'] as const) if (joined[f]?.length === 0) delete joined[f]
  const changed = { ...oldTimes, ...times }
  for (const key of Object.keys(oldTimes)) changed[key] = later(oldTimes[key], changed[key])
  if (differing(partsOf(newer), partsOf(joined)).length === 0) return { ...newer, changed }
  // Later than both, so each person's and each device's copy takes it.
  return { ...joined, updatedAt: justAfter(newer.updatedAt), changed }
}

/** Every week of both, each joined. */
export function joinWeeks(mine: Week[], theirs: Week[]): Week[] {
  return [...mine.map((m) => { const t = theirs.find((w) => w.id === m.id); return t === undefined ? m : joinWeek(m, t) }), ...theirs.filter((t) => !mine.some((m) => m.id === t.id))]
}
