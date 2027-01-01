/** The same extra item saved by two people, such as coffee, made one. Pure. */
import { live } from '../shared/records.ts'
import { justAfter } from '../shared/shareParts.ts'
import type { Extra, MenuData, Week } from './types.ts'

const latest = (times: string[]): string => times.reduce((a, b) => (a > b ? a : b))

/** The week with one item in place of the others, timed from their own times, so every copy comes out the same. */
function withOne(week: Week, keep: string, gone: string[]): Week {
  const listed = week.extras?.filter((id) => id === keep || gone.includes(id)) ?? []
  if (!listed.some((id) => gone.includes(id))) return week
  const ids = week.extras?.map((id) => (gone.includes(id) ? keep : id)) ?? []
  const next: Week = { ...week, extras: ids.filter((id, i) => ids.indexOf(id) === i), updatedAt: justAfter(week.updatedAt) }
  if (week.changed === undefined) return next
  const time = (id: string): string => week.changed?.['extras:' + id] ?? week.updatedAt
  next.changed = { ...week.changed, ['extras:' + keep]: latest([keep, ...listed].map(time)) }
  for (const id of listed) if (id !== keep) next.changed['extras:' + id] = justAfter(time(id))
  return next
}

/** The data with one live extra item of each name: the others are deleted, and the week's list has the one that is kept. */
export function oneOfEach(data: MenuData): MenuData {
  const named = new Map<string, Extra[]>()
  for (const e of live(data.extras ?? [])) {
    const name = e.name.trim().toLowerCase()
    named.set(name, [...(named.get(name) ?? []), e])
  }
  return [...named.values()].filter((same) => same.length > 1).reduce((next, same) => {
    // The one already on the week's list, then the lowest id, so every device keeps the same one.
    const unlisted = (e: Extra): number => (next.weeks.some((w) => w.deleted !== true && w.extras?.includes(e.id)) ? 0 : 1)
    const [kept, ...others] = [...same].sort((a, b) => unlisted(a) - unlisted(b) || (a.id < b.id ? -1 : 1))
    const [keep, gone] = [kept.id, others.map((e) => e.id)]
    const at = justAfter(latest(same.map((e) => e.updatedAt)))
    // An item with no shop takes the shop and aisle of the newest one that has them.
    const placed = kept.shop === '' ? others.filter((e) => e.shop !== '').sort((a, b) => (a.updatedAt > b.updatedAt ? -1 : 1))[0] : undefined
    const one = placed === undefined ? kept : { ...kept, shop: placed.shop, aisle: placed.aisle, updatedAt: at }
    return { ...next, extras: next.extras?.map((e) => (e.id === keep ? one : gone.includes(e.id) ? { ...e, deleted: true, updatedAt: at } : e)), weeks: next.weeks.map((w) => withOne(w, keep, gone)) }
  }, data)
}
