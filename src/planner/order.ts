/** Anything kept in order by a stored rank. */
export interface Ranked { id: string; rank?: number; importantRank?: number; updatedAt: string }

/** The order after `dragged` is dropped on `target`: it takes the target's place. */
export function dropOn(order: string[], dragged: string, target: string): string[] {
  const from = order.indexOf(dragged)
  const to = order.indexOf(target)
  if (from < 0 || to < 0 || from === to) return [...order]
  const next = order.filter((id) => id !== dragged)
  next.splice(to, 0, dragged)
  return next
}

/** `items` with rank 1, 2, 3… in the order of `order`; only items whose rank changes get `updatedAt` = `stamp`. */
export function rerank<T extends Ranked>(items: T[], order: string[], stamp: string, field: 'rank' | 'importantRank' = 'rank'): T[] {
  return items.map((item) => {
    const newRank = order.indexOf(item.id) + 1
    if (newRank === 0) return item
    if (item[field] === newRank) return item
    return { ...item, [field]: newRank, updatedAt: stamp }
  })
}
