# planner estimates.ts

**File:** `src/planner/estimates.ts`
**Tests:** `tests/planner-estimates.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/lists.ts`

## Purpose
The two estimates a task can carry, both also written by Claude's planner command: a size (H, M or L) and the
AI tokens it is expected to use, with the tokens it really used. Reading token amounts typed as `200k` or `1.5M`,
writing them back the same way, and the totals shown for a list, My Day and a Focus plan.

## Interface
```ts
import type { Size, Task } from './types.ts'

/** Sizes, largest first, with what each means. */
export const SIZES: { size: Size; label: string }[] = [
  { size: 'H', label: 'H: more than four hours' },
  { size: 'M', label: 'M: one to four hours' },
  { size: 'L', label: 'L: under an hour' },
]

export function parseTokens(text: string): number | null
export function formatTokens(tokens: number): string
export function taskTokens(task: Task): string
export function sizeTotal(tasks: Task[]): string
export function tokenTotal(tasks: Task[]): string
export function workTotal(tasks: Task[]): string
```

## Rules
- **parse-tokens**: `parseTokens` trims the text and removes commas; empty gives `null`. Otherwise it must be a number (digits, optionally a decimal point and more digits), then optionally spaces and `k`, `K`, `m` or `M`; `k` multiplies by 1,000 and `m` by 1,000,000, and the result is rounded to a whole number. Examples: `'200k'` gives `200000`, `'1.5M'` gives `1500000`, `'20 000'` throws, `'12,500'` gives `12500`, `' 950 '` gives `950`. Anything else throws `PlannerError('Write tokens as a number, such as 200k or 1.5M.')` (from `lists.ts`).
- **format-tokens**: `formatTokens` writes 1,000,000 or more as millions with at most one decimal and `M`, 1,000 or more as thousands with at most one decimal and `k`, and smaller amounts as the plain number; a trailing `.0` is dropped. Use `Number((x).toFixed(1)).toString()`. Examples: `1500000` gives `'1.5M'`, `2000000` gives `'2M'`, `200000` gives `'200k'`, `180500` gives `'180.5k'`, `950` gives `'950'`.
- **task-tokens**: `taskTokens` gives `formatTokens(actual) + ' of ' + formatTokens(estimate) + ' tokens'` when the task has both `tokensActual` and `tokenEstimate`; `formatTokens(estimate) + ' tokens'` with only the estimate; `formatTokens(actual) + ' tokens used'` with only the actual; and `''` with neither. Example: actual 180000 and estimate 200000 give `'180k of 200k tokens'`.
- **size-total**: `sizeTotal` counts the tasks that are not done, not deleted and have an `estimate`, by size, and writes the sizes that have any, in the order H, M, L, as `count + ' ' + size`, separated by `' · '`. Example: two H tasks and one L task give `'2 H · 1 L'`. None gives `''`.
- **token-total**: `tokenTotal` adds up `tokenEstimate` and `tokensActual` over the tasks that are not deleted (done ones too). When any task has `tokensActual`, it gives `formatTokens(actual sum) + ' of ' + formatTokens(estimate sum) + ' tokens'`; otherwise, when the estimate sum is above 0, `formatTokens(estimate sum) + ' tokens'`; otherwise `''`.
- **work-total**: `workTotal` gives `sizeTotal(tasks)` and `tokenTotal(tasks)` joined by `' · '`, leaving out an empty one; `''` when both are empty. Example: `'2 H · 1 L · 350k tokens'`.

## Out of scope
Turning sizes into hours, charts, comparing estimates over time.
