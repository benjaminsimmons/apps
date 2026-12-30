/** Round amounts for the side of a chart, from 0 to at or above `most`, in three to five steps. */
export function ticks(most: number): number[] {
  if (most <= 0) return [0, 1]
  const size = 10 ** Math.floor(Math.log10(most / 3))
  const step = [1, 2, 2.5, 5, 10].map((n) => n * size).find((s) => most / s <= 5) ?? size * 10
  return Array.from({ length: Math.ceil(most / step) + 1 }, (_, i) => i * step)
}

/** `$500k` or `$1.5m`. */
export function shortDollars(amount: number): string {
  if (amount >= 1_000_000) return '$' + Number((amount / 1_000_000).toFixed(2)) + 'm'
  return amount >= 1_000 ? '$' + Number((amount / 1_000).toFixed(1)) + 'k' : '$' + Math.round(amount)
}

/** Ages for the foot of the chart: every 5, 10 or 20 years, whichever gives at most seven. */
export function ageTicks(from: number, to: number): number[] {
  const step = [5, 10, 20].find((s) => (to - from) / s <= 6) ?? 20
  const first = Math.ceil(from / step) * step
  return Array.from({ length: Math.max(0, Math.floor((to - first) / step) + 1) }, (_, i) => first + i * step)
}
