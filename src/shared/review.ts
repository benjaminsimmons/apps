import type { Rec } from './records.ts'

export type ReviewKind = 'new' | 'changed' | 'same' | 'removed'

export interface ReviewRow<T extends Rec> {
  id: string
  kind: ReviewKind
  /** The arriving record. */
  theirs: T
  /** The live record here with the same id, or null for a new one. */
  mine: T | null
}

function sorted(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sorted)
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const key of Object.keys(value).sort()) out[key] = sorted((value as Record<string, unknown>)[key])
    return out
  }
  return value
}

function withoutStamp(record: Rec): Record<string, unknown> {
  const copy: Record<string, unknown> = { ...record }
  delete copy.updatedAt
  return copy
}

export function sameContent(a: Rec, b: Rec): boolean {
  return JSON.stringify(sorted(withoutStamp(a))) === JSON.stringify(sorted(withoutStamp(b)))
}

export function reviewItems<T extends Rec>(mine: T[], theirs: T[]): ReviewRow<T>[] {
  const result: ReviewRow<T>[] = []
  const seenIds = new Set<string>()
  
  // Create a map of live records from mine for quick lookup
  const liveMineMap = new Map<string, T>()
  for (const record of mine) {
    if (!record.deleted) {
      liveMineMap.set(record.id, record)
    }
  }
  
  for (const theirRecord of theirs) {
    // Skip if we've already processed this id
    if (seenIds.has(theirRecord.id)) continue
    seenIds.add(theirRecord.id)
    
    const existing = liveMineMap.get(theirRecord.id)
    
    if (theirRecord.deleted) {
      // Review removed: arriving record is deleted and there's a live record here
      if (existing) {
        result.push({
          id: theirRecord.id,
          kind: 'removed',
          theirs: theirRecord,
          mine: existing
        })
      }
      // If no live record here, skip (per rule review-removed)
    } else {
      // Review new or changed
      if (!existing) {
        // New record
        result.push({
          id: theirRecord.id,
          kind: 'new',
          theirs: theirRecord,
          mine: null
        })
      } else {
        // Check if content changed
        if (sameContent(existing, theirRecord)) {
          result.push({
            id: theirRecord.id,
            kind: 'same',
            theirs: theirRecord,
            mine: existing
          })
        } else {
          result.push({
            id: theirRecord.id,
            kind: 'changed',
            theirs: theirRecord,
            mine: existing
          })
        }
      }
    }
  }
  
  return result
}

export function takeChosen<T extends Rec>(mine: T[], rows: ReviewRow<T>[], chosen: string[], now: Date): T[] {
  // Create a copy of mine to avoid mutating the original
  const result = [...mine]
  
  // Create a map of chosen ids for quick lookup
  const chosenMap = new Set(chosen)
  
  // Process rows in order, but only apply changes for chosen ones
  for (const row of rows) {
    if (!chosenMap.has(row.id)) continue
    
    if (row.kind === 'new') {
      // Find if there's a deleted record with this id that we should replace
      const index = result.findIndex(r => r.id === row.id)
      if (index !== -1 && result[index].deleted) {
        // Replace the deleted record in place
        result[index] = { ...row.theirs, updatedAt: now.toISOString() }
      } else {
        // Add to end of array
        result.push({ ...row.theirs, updatedAt: now.toISOString() })
      }
    } else if (row.kind === 'changed') {
      // Find the record in mine and replace it in place
      const index = result.findIndex(r => r.id === row.id)
      if (index !== -1) {
        result[index] = { ...row.theirs, updatedAt: now.toISOString() }
      }
    } else if (row.kind === 'removed') {
      // Find the record in mine and replace it with a deleted version
      const index = result.findIndex(r => r.id === row.id)
      if (index !== -1) {
        result[index] = { ...result[index], deleted: true, updatedAt: now.toISOString() }
      }
    }
    // 'same' rows are ignored as they don't change anything
  }
  
  return result
}
