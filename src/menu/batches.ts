import type { Batch } from './types.ts'

/** Batches as the app counts on them: one for each day, oldest first, none empty. A file another app wrote may differ. */
export function tidyBatches(batches: Batch[]): Batch[] {
  const left = new Map<string, number>()
  for (const b of batches) left.set(b.made, (left.get(b.made) ?? 0) + b.left)
  return [...left].map(([made, n]) => ({ made, left: n })).filter((b) => b.left > 0).sort((a, b) => a.made.localeCompare(b.made))
}
