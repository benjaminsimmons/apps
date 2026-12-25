import type { Rec } from './records.ts'

/** True when the two records are the same apart from `updatedAt`. */
export function sameRecord(a: Rec, b: Rec): boolean {
  return JSON.stringify({ ...a, updatedAt: '' }) === JSON.stringify({ ...b, updatedAt: '' })
}

/** How many records in `after` are new or different from `before`, apart from `updatedAt`, and not deleted. */
export function changedCount<T extends Rec>(before: T[], after: T[]): number {
  const was = new Map(before.map((r) => [r.id, r]))
  return after.filter((a) => {
    if (a.deleted === true) return false
    const b = was.get(a.id)
    return b === undefined || !sameRecord(a, b)
  }).length
}

/** `current` with every record the change altered put back as it was, and every record it added marked deleted, each stamped `stamp`. */
export function putBack<T extends Rec>(before: T[], after: T[], current: T[], stamp: string): T[] {
  const was = new Map(before.map((r) => [r.id, r]))
  const out = [...current]
  for (const a of after) {
    const b = was.get(a.id)
    if (b !== undefined && sameRecord(a, b)) continue
    const back: T = b !== undefined
      ? { ...b, updatedAt: stamp }
      : { ...(current.find((r) => r.id === a.id) ?? a), deleted: true, updatedAt: stamp }
    const at = out.findIndex((r) => r.id === a.id)
    if (at >= 0) out[at] = back
    else out.push(back)
  }
  return out
}
