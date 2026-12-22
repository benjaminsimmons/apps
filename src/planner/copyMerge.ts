import type { PlannerData } from './types.ts'

/** When Claude's copy was last merged in, and how many records it changed. */
export interface CopyMerge { at: string; changes: number }

function isSameRecord<T extends { id: string; updatedAt: string }>(a: T, b: T): boolean {
  return a.id === b.id && a.updatedAt === b.updatedAt
}

function isNewRecord<T extends { id: string }>(record: T, others: T[]): boolean {
  return !others.some(other => other.id === record.id)
}

export function mergeChanges(before: PlannerData, after: PlannerData): number {
  let count = 0

  // Check lists
  for (const list of after.lists) {
    if (isNewRecord(list, before.lists) || !isSameRecord(list, before.lists.find(l => l.id === list.id)!)) {
      count++
    }
  }

  // Check tasks
  for (const task of after.tasks) {
    if (isNewRecord(task, before.tasks) || !isSameRecord(task, before.tasks.find(t => t.id === task.id)!)) {
      count++
    }
  }

  // Check areas
  for (const area of after.areas) {
    if (isNewRecord(area, before.areas) || !isSameRecord(area, before.areas.find(a => a.id === area.id)!)) {
      count++
    }
  }

  // Check plans
  for (const plan of after.plans) {
    if (isNewRecord(plan, before.plans) || !isSameRecord(plan, before.plans.find(p => p.id === plan.id)!)) {
      count++
    }
  }

  return count
}

function formatTimeAgo(at: string, now: Date): string {
  const atDate = new Date(at)
  const diffMs = now.getTime() - atDate.getTime()
  
  if (diffMs < 0) {
    return 'just now'
  }
  
  const diffMins = Math.floor(diffMs / 60_000)
  
  if (diffMins < 1) {
    return 'just now'
  }
  
  if (diffMins < 60) {
    return `${diffMins} minute${diffMins === 1 ? '' : 's'} ago`
  }
  
  const diffHours = Math.floor(diffMins / 60)
  
  if (diffHours < 24) {
    return `${diffHours} hour${diffHours === 1 ? '' : 's'} ago`
  }
  
  // Format as YYYY-MM-DD
  return `on ${atDate.getUTCFullYear()}-${String(atDate.getUTCMonth() + 1).padStart(2, '0')}-${String(atDate.getUTCDate()).padStart(2, '0')}`
}

function formatChanges(count: number): string {
  if (count === 0) {
    return 'no changes'
  }
  
  if (count === 1) {
    return '1 change'
  }
  
  return `${count} changes`
}

export function mergeLine(last: CopyMerge | undefined, now: Date): string {
  if (!last) {
    return "Claude's copy has not been merged in yet."
  }
  
  const timeAgo = formatTimeAgo(last.at, now)
  const changes = formatChanges(last.changes)
  
  return `Claude's copy last merged in ${timeAgo}, bringing ${changes}.`
}
