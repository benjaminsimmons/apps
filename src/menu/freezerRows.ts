import { dayLabel } from '../shared/dates.ts'
import { bestBy, liveFreezer, portionsLeft, runningLow } from './freezer.ts'
import type { Batch, DateString, FreezerItem, FreezerKind, MenuData } from './types.ts'

/** One snack or dessert as the list shows it. */
export interface FreezerRow {
  id: string
  name: string
  facts: string
  /** What needs attention, or `''`. */
  warning: string
  planned: boolean
  /** The day the oldest batch was made, or null when none is left. */
  oldest: DateString | null
}

/** A day with its year, as frozen food can last into the next one: `Tue 5 Jan 2027`. */
export const longDay = (date: DateString): string => dayLabel(date) + ' ' + date.slice(0, 4)

export const isPast = (item: FreezerItem, batch: Batch, today: DateString): boolean => bestBy(item, batch) < today

export function freezerRows(data: MenuData, kind: FreezerKind, today: DateString): FreezerRow[] {
  const low = runningLow(data).map((i) => i.id)
  return liveFreezer(data).filter((i) => i.kind === kind).map((item) => {
    const left = portionsLeft(item)
    const oldest = item.batches.length > 0 ? item.batches[0] : null
    const facts = [left === 0 ? 'None in the freezer' : left + ' in the freezer']
    if (oldest !== null) facts.push('oldest best by ' + longDay(bestBy(item, oldest)))
    if (item.toMake === true) facts.push('batch planned')
    const warnings = [...(oldest !== null && isPast(item, oldest, today) ? ['Some are past their best'] : []), ...(low.includes(item.id) ? ['Time to make more'] : [])]
    return { id: item.id, name: item.name, facts: facts.join(' · '), warning: warnings.join(' · '), planned: item.toMake === true, oldest: oldest?.made ?? null }
  })
}
