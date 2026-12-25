# planner order.ts

**File:** `src/planner/order.ts`
**Tests:** `tests/planner-order.test.ts`
**Depends on:** none

## Purpose
The order maths every drag in Planner shares: where an item lands when it is dropped on another, and the
`rank` numbers that keep an order once it is saved. Pure functions, no React, no Planner data shape.

## Interface
```ts
/** Anything kept in order by a stored rank. */
export interface Ranked { id: string; rank?: number; importantRank?: number; updatedAt: string }

/** The order after `dragged` is dropped on `target`: it takes the target's place. */
export function dropOn(order: string[], dragged: string, target: string): string[]

/** `items` with rank 1, 2, 3… in the order of `order`; only items whose rank changes get `updatedAt` = `stamp`. */
export function rerank<T extends Ranked>(items: T[], order: string[], stamp: string, field: 'rank' | 'importantRank' = 'rank'): T[]
```

## Rules
- **drop-down**: dropping an item on one further down puts it just after that one: `dropOn(['a','b','c','d'], 'a', 'c')` is `['b','c','a','d']`.
- **drop-up**: dropping an item on one further up puts it just before that one: `dropOn(['a','b','c','d'], 'd', 'b')` is `['a','d','b','c']`.
- **drop-same**: dropping an item on itself, or naming an id that is not in `order`, returns a copy of `order` unchanged.
- **rerank**: each item whose id is in `order` gets `field` (`rank` unless another is named) = its place in `order` plus 1; items not in `order` are returned as they are; the result keeps the items' own array order, never sorts them.
- **rerank-touches-changed**: an item whose rank is already right is returned as the same object (`===`), so its `updatedAt` is not changed; an item whose rank changes gets `updatedAt: stamp`.
- **pure**: neither function changes its arguments.

## Shape
```ts
export function dropOn(order: string[], dragged: string, target: string): string[] {
  const from = order.indexOf(dragged)
  const to = order.indexOf(target)
  if (from < 0 || to < 0 || from === to) return [...order]
  const next = order.filter((id) => id !== dragged)
  next.splice(to, 0, dragged)
  return next
}
```

## Out of scope
What is being ordered, and saving it (the callers do that).
