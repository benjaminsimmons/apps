import type { PlannerData } from './types.ts'
import type { Rec } from '../shared/records.ts'
import { todayString } from '../shared/dates.ts'

/** When Claude's copy was last merged in, and how many records it changed. */
export interface CopyMerge { at: string; changes: number }

const PARTS = ['lists', 'tasks', 'areas', 'plans', 'fields', 'searches', 'proposals'] as const

function records(data: PlannerData, part: (typeof PARTS)[number]): Rec[] {
  return data[part] ?? []
}

export function mergeChanges(before: PlannerData, after: PlannerData): number {
  let count = 0
  for (const part of PARTS) {
    const old = new Map(records(before, part).map((r) => [r.id, r.updatedAt]))
    for (const r of records(after, part)) if (old.get(r.id) !== r.updatedAt) count += 1
  }
  return count
}

function when(at: string, now: Date): string {
  const minutes = Math.floor((now.getTime() - new Date(at).getTime()) / 60_000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return minutes === 1 ? '1 minute ago' : `${minutes} minutes ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return hours === 1 ? '1 hour ago' : `${hours} hours ago`
  return `on ${todayString(new Date(at))}`
}

function changes(count: number): string {
  if (count === 0) return 'no changes'
  return count === 1 ? '1 change' : `${count} changes`
}

export function mergeLine(last: CopyMerge | undefined, now: Date): string {
  if (last === undefined) return "Claude's copy has not been merged in yet."
  return `Claude's copy last merged in ${when(last.at, now)}, bringing ${changes(last.changes)}.`
}
