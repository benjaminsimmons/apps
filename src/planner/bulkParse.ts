import type { PlannerData } from './types.ts'
import { BULK_UNREADABLE, MAX_BULK, type BulkAction } from './bulkTypes.ts'
import { PlannerError } from './lists.ts'
import { readBulkAction } from './bulkReadOne.ts'

export function parseBulk(text: string, data: PlannerData): BulkAction[] {
  const first = text.indexOf('[')
  const last = text.lastIndexOf(']')
  if (first === -1 || last === -1 || first >= last) {
    throw new PlannerError(BULK_UNREADABLE)
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(text.slice(first, last + 1))
  } catch {
    throw new PlannerError(BULK_UNREADABLE)
  }

  if (!Array.isArray(parsed)) {
    throw new PlannerError(BULK_UNREADABLE)
  }

  const actions: BulkAction[] = []
  for (const item of parsed) {
    if (typeof item !== 'object' || item === null) continue

    const obj = item as Record<string, unknown>

    const action = readBulkAction(obj, data)
    if (action) {
      actions.push(action)
      if (actions.length >= MAX_BULK) break
    }
  }

  return actions
}
