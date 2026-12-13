/** A saved record. `updatedAt` is an ISO 8601 time from `Date.toISOString()`. `deleted` marks a removed record. */
export interface Rec {
  id: string
  updatedAt: string
  deleted?: boolean
}

export function touch<T extends Rec>(record: T, now: Date): T {
  return {
    ...record,
    updatedAt: now.toISOString()
  }
}

export function mergeRecords<T extends Rec>(mine: T[], theirs: T[]): T[] {
  // Create a map of all records by ID from both lists
  const allRecords = new Map<string, T>()
  
  // Process mine first to preserve order
  for (const record of mine) {
    allRecords.set(record.id, record)
  }
  
  // Process theirs, potentially overwriting records from mine
  for (const record of theirs) {
    const existing = allRecords.get(record.id)
    if (!existing || record.updatedAt > existing.updatedAt) {
      allRecords.set(record.id, record)
    } else if (record.updatedAt === existing.updatedAt) {
      // When timestamps are equal, keep the one from mine
      // (already in the map, so no change needed)
    }
  }
  
  // Build result array maintaining order: mine records first, then theirs records
  const result: T[] = []
  const seenIds = new Set<string>()
  
  // Add records from mine in their original order
  for (const record of mine) {
    if (!seenIds.has(record.id)) {
      result.push(record)
      seenIds.add(record.id)
    }
  }
  
  // Add records from theirs that aren't already in the result
  for (const record of theirs) {
    if (!seenIds.has(record.id)) {
      result.push(record)
      seenIds.add(record.id)
    }
  }
  
  // Resolve conflicts by replacing with the newer version
  const finalResult: T[] = []
  for (const record of result) {
    const resolvedRecord = allRecords.get(record.id)
    if (resolvedRecord) {
      finalResult.push(resolvedRecord)
    }
  }
  
  return finalResult
}

export function live<T extends Rec>(records: T[]): T[] {
  return records.filter(record => !record.deleted)
}

/** Sorts things by name, ignoring case: `list.sort(byName)`. */
export function byName(a: { name: string }, b: { name: string }): number {
  return a.name.toLowerCase().localeCompare(b.name.toLowerCase())
}
